import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { CategoryCode } from "@/generated/prisma/client";
import {
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth";
import { checkPcCompatibility } from "@/lib/compatibility";
import {
  productIncludeWithSpec,
  toCompatibilityInput,
} from "@/lib/product-serializer";
import prisma from "@/lib/prisma";
import {
  signQuotationPayload,
  type QuotationCanonicalPayload,
} from "@/lib/quotation-crypto";
import { generateQuotationPdfBytes } from "@/lib/quotation-pdf";
import {
  generateShareCode,
  generateVerifyCode,
  sanitizeText,
} from "@/lib/security";

const createQuotationSchema = z.object({
  buildId: z.string().optional(),
  shareCode: z.string().optional(),
  customerName: z.string().trim().min(2).max(120).default("Khách hàng TechForge"),
  customerEmail: z.string().trim().email().default("customer@techforge.vn"),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        slotRole: z.nativeEnum(CategoryCode),
        quantity: z.number().int().min(1).max(8).default(1),
      }),
    )
    .optional(),
});

export async function GET(request: NextRequest) {
  try {
    const code = new URL(request.url).searchParams.get("code")?.trim();
    if (!code) {
      return apiValidationError("Vui lòng truyền mã báo giá (?code=TFQ-...).");
    }

    const quotation = await prisma.quotation.findUnique({
      where: { verifyCode: code },
      include: {
        build: {
          include: {
            items: {
              include: { product: { include: productIncludeWithSpec } },
            },
          },
        },
      },
    });

    if (!quotation) {
      return apiNotFound("Không tìm thấy báo giá với mã này.");
    }

    const pdfBytes = await generateQuotationPdfBytes({
      verifyCode: quotation.verifyCode,
      shareCode: quotation.build.shareCode,
      buildName: quotation.build.buildName,
      targetSegment: quotation.build.targetSegment,
      customerName: quotation.customerName || "Khách hàng TechForge",
      customerEmail: quotation.customerEmail || "customer@techforge.vn",
      createdAt: quotation.createdAt,
      expiresAt: quotation.expiresAt,
      totalAmount: Number(quotation.totalAmount),
      totalWattage: quotation.build.totalWattage,
      isCompatible: quotation.build.isCompatible,
      docHashSha256: quotation.docHashSha256,
      publicKeyId: quotation.publicKeyId || "techforge-rsa-v1",
      items: quotation.build.items.map((bi) => ({
        slotRole: bi.slotRole,
        sku: bi.product.sku,
        name: bi.product.name,
        quantity: bi.quantity,
        unitPrice: Number(bi.product.salePrice),
      })),
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="bao-gia-${quotation.verifyCode}.pdf"`,
        "X-Verify-Code": quotation.verifyCode,
        "X-Doc-Hash": quotation.docHashSha256,
      },
    });
  } catch {
    return apiServerError("Không thể tải file PDF báo giá.");
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createQuotationSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Dữ liệu tạo báo giá không hợp lệ.", parsed.error.issues, 400);
    }

    const { buildId, shareCode } = parsed.data;
    const customerName = sanitizeText(parsed.data.customerName);
    const customerEmail = parsed.data.customerEmail.toLowerCase();
    const user = await getCurrentUser(request);

    let build = buildId || shareCode
      ? await prisma.pcBuild.findFirst({
          where: buildId ? { id: buildId } : { shareCode },
          include: {
            items: { include: { product: { include: productIncludeWithSpec } } },
          },
        })
      : null;

    if (!build && parsed.data.items && parsed.data.items.length > 0) {
      const mergedMap = new Map<
        string,
        { productId: string; slotRole: CategoryCode; quantity: number }
      >();
      for (const item of parsed.data.items) {
        const cur = mergedMap.get(item.productId);
        if (cur) cur.quantity += item.quantity;
        else mergedMap.set(item.productId, { ...item });
      }
      const mergedItems = Array.from(mergedMap.values());
      const products = await prisma.product.findMany({
        where: { id: { in: mergedItems.map((i) => i.productId) }, isActive: true },
        include: productIncludeWithSpec,
      });
      if (products.length !== mergedItems.length) {
        return apiValidationError("Một số linh kiện trong báo giá không hợp lệ.");
      }

      const productMap = new Map(products.map((p) => [p.id, p]));
      const compat = checkPcCompatibility(
        mergedItems.map((i) => toCompatibilityInput(productMap.get(i.productId)!, i.slotRole, i.quantity)),
      );
      const totalPrice = mergedItems.reduce(
        (sum, i) => sum + Number(productMap.get(i.productId)!.salePrice) * i.quantity,
        0,
      );

      build = await prisma.pcBuild.create({
        data: {
          buildName: `Báo giá ${customerName}`,
          shareCode: generateShareCode(),
          targetSegment: compat.targetSegment,
          totalPrice,
          totalWattage: compat.estimatedSystemWatt,
          isCompatible: compat.isCompatible,
          userId: user?.id ?? null,
          items: {
            create: mergedItems.map((i) => ({
              productId: i.productId,
              slotRole: i.slotRole,
              quantity: i.quantity,
            })),
          },
        },
        include: {
          items: { include: { product: { include: productIncludeWithSpec } } },
        },
      });
    }

    if (!build) {
      return apiValidationError("Cần truyền buildId, shareCode hoặc danh sách linh kiện để xuất báo giá.");
    }

    const verifyCode = generateVerifyCode();
    // Làm tròn xuống giây để DateTime MySQL không bị sai lệch mili-giây khi verify
    const expiresAt = new Date(Math.floor((Date.now() + 30 * 24 * 60 * 60 * 1000) / 1000) * 1000);
    const totalAmount = build.items.reduce(
      (sum, bi) => sum + Number(bi.product.salePrice) * bi.quantity,
      0,
    );

    const canonicalPayload: QuotationCanonicalPayload = {
      verifyCode,
      buildId: build.id,
      shareCode: build.shareCode,
      customerName,
      customerEmail,
      totalAmount,
      expiresAtIso: expiresAt.toISOString(),
      items: build.items.map((bi) => ({
        sku: bi.product.sku,
        name: bi.product.name,
        slotRole: bi.slotRole,
        quantity: bi.quantity,
        unitPrice: Number(bi.product.salePrice),
      })),
    };

    const { docHashSha256, digitalSignature, publicKeyId } =
      signQuotationPayload(canonicalPayload);

    const quotation = await prisma.quotation.create({
      data: {
        verifyCode,
        buildId: build.id,
        userId: user?.id ?? null,
        customerName,
        customerEmail,
        totalAmount,
        docHashSha256,
        digitalSignature,
        publicKeyId,
        expiresAt,
      },
    });

    const format = new URL(request.url).searchParams.get("format");
    if (format === "json") {
      return apiSuccess(
        {
          quotation: {
            id: quotation.id,
            verifyCode: quotation.verifyCode,
            buildId: quotation.buildId,
            shareCode: build.shareCode,
            totalAmount: Number(quotation.totalAmount),
            docHashSha256: quotation.docHashSha256,
            publicKeyId: quotation.publicKeyId,
            expiresAt: quotation.expiresAt.toISOString(),
          },
          verifyUrl: `/verify-quote?code=${quotation.verifyCode}`,
          pdfDownloadUrl: `/api/build-pc/quotation?code=${quotation.verifyCode}`,
        },
        201,
      );
    }

    const pdfBytes = await generateQuotationPdfBytes({
      verifyCode: quotation.verifyCode,
      shareCode: build.shareCode,
      buildName: build.buildName,
      targetSegment: build.targetSegment,
      customerName,
      customerEmail,
      createdAt: quotation.createdAt,
      expiresAt: quotation.expiresAt,
      totalAmount,
      totalWattage: build.totalWattage,
      isCompatible: build.isCompatible,
      docHashSha256,
      publicKeyId,
      items: build.items.map((bi) => ({
        slotRole: bi.slotRole,
        sku: bi.product.sku,
        name: bi.product.name,
        quantity: bi.quantity,
        unitPrice: Number(bi.product.salePrice),
      })),
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 201,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="bao-gia-${quotation.verifyCode}.pdf"`,
        "X-Verify-Code": quotation.verifyCode,
        "X-Doc-Hash": quotation.docHashSha256,
      },
    });
  } catch {
    return apiServerError("Không thể xuất báo giá PDF ký số.");
  }
}
