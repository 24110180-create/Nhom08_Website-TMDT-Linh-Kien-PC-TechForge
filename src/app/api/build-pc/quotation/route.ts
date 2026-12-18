import { z } from "zod";
import type { CategoryCode, TargetSegment } from "@/generated/prisma/enums";
import { apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";
import { getAuthUser } from "@/lib/auth";
import {
  checkPcCompatibility,
  type PcBuildComponentInput,
} from "@/lib/compatibility";
import { generateShareCode, generateVerifyCode } from "@/lib/format";
import { generateQuotationPdfBytes } from "@/lib/pdf-quotation";
import prisma from "@/lib/prisma";
import {
  hashQuotationPayload,
  signQuotationHash,
} from "@/lib/signature";

const VALID_SLOTS = [
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
] as const;

const createQuotationSchema = z.object({
  buildId: z.string().optional(),
  buildName: z.string().min(2).max(120).optional(),
  customerName: z.string().min(2).max(100).optional(),
  customerEmail: z.string().email().optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        slotRole: z.enum(VALID_SLOTS),
        quantity: z.number().int().min(1).max(8).default(1),
      }),
    )
    .min(1, "Cần chọn ít nhất 1 linh kiện để xuất báo giá."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createQuotationSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message || "Dữ liệu xuất báo giá không hợp lệ.",
      );
    }

    const dbProducts = await prisma.product.findMany({
      where: {
        id: { in: parsed.data.items.map((i) => i.productId) },
        isActive: true,
      },
      include: { spec: true },
    });
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    const resolvedItems = parsed.data.items
      .map((item) => ({
        slotRole: item.slotRole as CategoryCode,
        quantity: item.quantity,
        product: productMap.get(item.productId),
      }))
      .filter((x): x is { slotRole: CategoryCode; quantity: number; product: NonNullable<typeof x.product> } =>
        Boolean(x.product),
      );

    if (resolvedItems.length === 0) {
      return apiValidationError("Không tìm thấy linh kiện hợp lệ trong kho.");
    }

    const compatInput: PcBuildComponentInput[] = resolvedItems.map((item) => ({
      slotRole: item.slotRole,
      quantity: item.quantity,
      name: item.product.name,
      salePrice: Number(item.product.salePrice),
      spec: item.product.spec
        ? {
            socket: item.product.spec.socket,
            ramType: item.product.spec.ramType,
            ramSlots: item.product.spec.ramSlots,
            maxRamGb: item.product.spec.maxRamGb,
            ramCapacityGb: item.product.spec.ramCapacityGb,
            tdpWatt: item.product.spec.tdpWatt,
            psuWattage: item.product.spec.psuWattage,
            formFactor: item.product.spec.formFactor,
            vgaLengthMm: item.product.spec.vgaLengthMm,
            caseMaxVgaMm: item.product.spec.caseMaxVgaMm,
            specJson:
              (item.product.spec.specJson as Record<string, unknown> | null) ??
              null,
          }
        : null,
    }));

    const compatibility = checkPcCompatibility(compatInput);
    const totalAmount = resolvedItems.reduce(
      (sum, item) => sum + Number(item.product.salePrice) * item.quantity,
      0,
    );

    const user = getAuthUser(request);
    const buildName =
      parsed.data.buildName?.trim() ||
      `Cấu hình TechForge ${compatibility.targetSegment}`;

    let buildId = parsed.data.buildId;
    if (buildId) {
      const existingBuild = await prisma.pcBuild.findUnique({
        where: { id: buildId },
      });
      if (!existingBuild) buildId = undefined;
    }

    if (!buildId) {
      const createdBuild = await prisma.pcBuild.create({
        data: {
          buildName,
          shareCode: generateShareCode(),
          targetSegment: compatibility.targetSegment as TargetSegment,
          totalPrice: totalAmount,
          totalWattage: compatibility.estimatedSystemWatt,
          isCompatible: compatibility.isCompatible,
          userId: user?.sub ?? null,
          items: {
            create: resolvedItems.map((item) => ({
              productId: item.product.id,
              slotRole: item.slotRole,
              quantity: item.quantity,
            })),
          },
        },
      });
      buildId = createdBuild.id;
    }

    const verifyCode = generateVerifyCode();
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + 14 * 24 * 60 * 60 * 1000);

    const canonicalPayload = {
      verifyCode,
      buildId,
      buildName,
      totalAmount,
      items: resolvedItems.map((item) => ({
        sku: item.product.sku,
        slotRole: item.slotRole,
        quantity: item.quantity,
        unitPrice: Number(item.product.salePrice),
      })),
    };

    const docHashSha256 = hashQuotationPayload(canonicalPayload);
    const { signature, publicKeyId } = signQuotationHash(docHashSha256);

    const customerName =
      parsed.data.customerName?.trim() || user?.fullName || "Khách hàng TechForge PC";
    const customerEmail =
      parsed.data.customerEmail?.trim() || user?.email || null;

    await prisma.quotation.create({
      data: {
        verifyCode,
        buildId,
        userId: user?.sub ?? null,
        customerName,
        customerEmail,
        totalAmount,
        docHashSha256,
        digitalSignature: signature,
        publicKeyId,
        expiresAt,
        createdAt,
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const verifyUrl = `${appUrl}/verify-quote?code=${encodeURIComponent(verifyCode)}`;

    const pdfBytes = await generateQuotationPdfBytes({
      verifyCode,
      verifyUrl,
      buildName,
      targetSegment: compatibility.targetSegment,
      estimatedWattage: compatibility.estimatedSystemWatt,
      customerName,
      customerEmail,
      totalAmount,
      createdAt,
      expiresAt,
      docHashSha256,
      digitalSignature: signature,
      publicKeyId,
      items: resolvedItems.map((item) => ({
        slotRole: item.slotRole,
        sku: item.product.sku,
        name: item.product.name,
        brand: item.product.brand,
        quantity: item.quantity,
        unitPrice: Number(item.product.salePrice),
      })),
    });

    const pdfBase64 = Buffer.from(pdfBytes).toString("base64");

    return apiSuccess(
      {
        verifyCode,
        verifyUrl,
        docHashSha256,
        digitalSignature: signature,
        publicKeyId,
        expiresAt,
        filename: `TechForge-BaoGia-${verifyCode}.pdf`,
        pdfBase64,
      },
      201,
    );
  } catch (error) {
    console.error("[POST /api/build-pc/quotation]", error);
    return apiServerError("Không thể tạo báo giá PDF ký số.");
  }
}
