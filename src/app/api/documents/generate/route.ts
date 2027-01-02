import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  apiForbidden,
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiUnauthorized,
  apiValidationError,
} from "@/lib/api-response";
import { getSessionUser } from "@/lib/auth";
import { evaluatePcBuild, type ProductSpecsJson } from "@/lib/compatibility";
import { renderDigitalDocumentPdf, type PdfLineItem } from "@/lib/pdf-document";
import prisma from "@/lib/prisma";
import { generateDocCode, sanitizeText, verifySameOrigin } from "@/lib/security";
import { signDigitalDocument } from "@/lib/signature";

const generateDocSchema = z.discriminatedUnion("docType", [
  z.object({
    docType: z.literal("BUILD_QUOTE"),
    buildName: z.string().trim().min(2).max(120).optional(),
    customerName: z.string().trim().max(120).optional(),
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          quantity: z.number().int().min(1).max(4).default(1),
        }),
      )
      .min(1, "Vui lòng chọn ít nhất 1 linh kiện để xuất báo giá."),
  }),
  z.object({
    docType: z.literal("ORDER_INVOICE"),
    orderId: z.string().min(1),
  }),
]);

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return apiForbidden("Origin không hợp lệ.");
    }

    const body = await request.json().catch(() => null);
    const parsed = generateDocSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Yêu cầu xuất chứng từ không hợp lệ.", parsed.error.issues, 400);
    }

    const user = await getSessionUser(request);
    const format = request.nextUrl.searchParams.get("format") === "json" ? "json" : "pdf";
    const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin).replace(/\/+$/, "");

    if (parsed.data.docType === "BUILD_QUOTE") {
      // Cho phép khách chưa đăng nhập xuất báo giá PDF trực tiếp!
      const ids = Array.from(new Set(parsed.data.items.map((i) => i.productId)));
      const products = await prisma.product.findMany({
        where: { id: { in: ids }, isActive: true },
        include: { category: true },
      });
      const byId = new Map(products.map((p) => [p.id, p]));

      const pdfItems: PdfLineItem[] = [];
      const evalInputs = [];
      for (const reqItem of parsed.data.items) {
        const p = byId.get(reqItem.productId);
        if (!p) continue;
        pdfItems.push({
          slotCode: p.category.code,
          sku: p.sku,
          name: p.name,
          quantity: reqItem.quantity,
          unitPrice: Number(p.price),
        });
        evalInputs.push({
          slotCode: p.category.code,
          name: p.name,
          price: Number(p.price),
          quantity: reqItem.quantity,
          specs: (p.specs ?? {}) as ProductSpecsJson,
        });
      }

      if (pdfItems.length === 0) {
        return apiValidationError("Không tìm thấy linh kiện hợp lệ.", undefined, 400);
      }

      const evaluation = evaluatePcBuild(evalInputs);
      const docCode = generateDocCode("QT");
      const createdAtIso = new Date().toISOString();
      const canonicalPayload = {
        docCode,
        docType: "BUILD_QUOTE",
        segment: evaluation.segment,
        totalAmount: evaluation.totalPrice,
        items: pdfItems
          .map((it) => ({
            slotCode: it.slotCode,
            sku: it.sku,
            name: it.name,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
          }))
          .sort((a, b) => a.sku.localeCompare(b.sku)),
      };

      const { payloadHash, digitalSignature } = signDigitalDocument(canonicalPayload);

      const saved = await prisma.digitalDocument.create({
        data: {
          docCode,
          docType: "BUILD_QUOTE",
          userId: user?.id ?? null,
          referenceId: docCode,
          payloadJson: canonicalPayload,
          payloadHash,
          digitalSignature,
        },
      });

      const verifyUrl = `${baseUrl}/verify-document?code=${saved.docCode}`;
      if (format === "json") {
        return apiSuccess(
          {
            docCode: saved.docCode,
            docType: saved.docType,
            payloadHash,
            digitalSignature,
            verifyUrl,
            totalAmount: evaluation.totalPrice,
          },
          201,
        );
      }

      const pdfBytes = await renderDigitalDocumentPdf({
        docCode: saved.docCode,
        docType: "BUILD_QUOTE",
        title: sanitizeText(parsed.data.buildName || `Báo giá cấu hình ${evaluation.segment}`),
        subtitle: `Phân khúc đề xuất: ${evaluation.segment} · Số lượng hạng mục: ${pdfItems.length}`,
        customerName: sanitizeText(parsed.data.customerName || user?.fullName || "Khách hàng TechForge"),
        customerEmail: user?.email,
        subtotal: evaluation.totalPrice,
        totalAmount: evaluation.totalPrice,
        totalTdp: evaluation.estimatedTdp,
        isCompatible: evaluation.isCompatible,
        payloadHash,
        digitalSignature,
        verifyUrl,
        createdAtIso,
        items: pdfItems,
      });

      return new NextResponse(Buffer.from(pdfBytes), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${saved.docCode}.pdf"`,
          "X-Document-Code": saved.docCode,
          "Cache-Control": "no-store",
        },
      });
    }

    // ORDER_INVOICE — bắt buộc đăng nhập và sở hữu đơn (hoặc STAFF/ADMIN)
    if (!user) {
      return apiUnauthorized("Vui lòng đăng nhập để tải hóa đơn điện tử.");
    }

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id: parsed.data.orderId }, { orderCode: parsed.data.orderId }],
      },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        items: {
          include: {
            product: { include: { category: true } },
          },
        },
      },
    });
    if (!order) {
      return apiNotFound("Không tìm thấy đơn hàng.");
    }
    if (order.userId !== user.id && user.role === "CUSTOMER") {
      return apiForbidden("Bạn không có quyền tải hóa đơn của đơn hàng này.");
    }

    const pdfItems: PdfLineItem[] = order.items.map((it) => ({
      slotCode: it.product.category.code,
      sku: it.product.sku,
      name: it.product.name,
      quantity: it.quantity,
      unitPrice: Number(it.unitPrice),
    }));

    const existingDoc = await prisma.digitalDocument.findFirst({
      where: { docType: "ORDER_INVOICE", referenceId: order.id },
      orderBy: { createdAt: "desc" },
    });

    let docRecord = existingDoc;
    if (!docRecord) {
      const docCode = generateDocCode("INV");
      const canonicalPayload = {
        docCode,
        docType: "ORDER_INVOICE",
        orderCode: order.orderCode,
        totalAmount: Number(order.totalAmount),
        items: pdfItems
          .map((it) => ({
            slotCode: it.slotCode,
            sku: it.sku,
            name: it.name,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
          }))
          .sort((a, b) => a.sku.localeCompare(b.sku)),
      };
      const { payloadHash, digitalSignature } = signDigitalDocument(canonicalPayload);
      docRecord = await prisma.digitalDocument.create({
        data: {
          docCode,
          docType: "ORDER_INVOICE",
          userId: order.userId,
          referenceId: order.id,
          payloadJson: canonicalPayload,
          payloadHash,
          digitalSignature,
        },
      });
    }

    const verifyUrl = `${baseUrl}/verify-document?code=${docRecord.docCode}`;
    const pdfBytes = await renderDigitalDocumentPdf({
      docCode: docRecord.docCode,
      docType: "ORDER_INVOICE",
      orderCode: order.orderCode,
      title: `Hóa đơn điện tử — Đơn hàng #${order.orderCode}`,
      subtitle: `Trạng thái đơn: ${order.status} · Khoảng cách giao: ${Number(order.distanceKm)} km`,
      customerName: order.user.fullName,
      customerEmail: order.user.email,
      shippingAddress: `${order.shippingAddress} (${order.province})`,
      subtotal: Number(order.subtotal),
      discountAmount: Number(order.discountAmount),
      shippingFee: Number(order.shippingFee),
      totalAmount: Number(order.totalAmount),
      payloadHash: docRecord.payloadHash,
      digitalSignature: docRecord.digitalSignature,
      verifyUrl,
      createdAtIso: docRecord.createdAt.toISOString(),
      items: pdfItems,
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${docRecord.docCode}.pdf"`,
        "X-Document-Code": docRecord.docCode,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[PDF Generate Error]", err);
    return apiServerError("Không thể sinh file PDF chứng từ lúc này.");
  }
}
