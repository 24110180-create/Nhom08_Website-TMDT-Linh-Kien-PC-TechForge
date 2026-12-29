import { NextResponse, type NextRequest } from "next/server";
import {
  apiForbidden,
  apiNotFound,
  apiServerError,
  apiValidationError,
} from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import { renderDigitalDocumentPdf, type PdfLineItem } from "@/lib/pdf-document";
import prisma from "@/lib/prisma";

interface StoredDocPayload {
  orderCode?: string;
  segment?: string;
  totalAmount?: number;
  items?: Array<{
    slotCode?: string;
    sku?: string;
    name?: string;
    quantity?: number;
    unitPrice?: number;
  }>;
}

export async function GET(request: NextRequest) {
  // Gọi requireAuth NGOÀI try/catch để Next.js 16 Cache Components xử lý dynamic bailout đúng chuẩn
  const { user, response } = await requireAuth(request);
  if (response) return response;

  try {
    const code = request.nextUrl.searchParams.get("code")?.trim().toUpperCase() ?? "";
    if (!code) {
      return apiValidationError("Thiếu mã chứng từ.", undefined, 400);
    }

    const doc = await prisma.digitalDocument.findUnique({
      where: { docCode: code },
      include: { user: { select: { id: true, fullName: true, email: true } } },
    });
    if (!doc) {
      return apiNotFound(`Không tìm thấy chứng từ "${code}".`);
    }

    if (user.role === "CUSTOMER" && doc.userId && doc.userId !== user.id) {
      return apiForbidden("Bạn không có quyền tải chứng từ này.");
    }

    const payload = (doc.payloadJson ?? {}) as StoredDocPayload;
    const items: PdfLineItem[] = (payload.items ?? []).map((it) => ({
      slotCode: it.slotCode ?? "ITEM",
      sku: it.sku ?? "N/A",
      name: it.name ?? "Linh kiện PC",
      quantity: it.quantity ?? 1,
      unitPrice: Number(it.unitPrice ?? 0),
    }));

    const totalAmount = Number(
      payload.totalAmount ??
        items.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0),
    );
    const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin).replace(/\/+$/, "");
    const verifyUrl = `${baseUrl}/verify-document?code=${doc.docCode}`;

    const pdfBytes = await renderDigitalDocumentPdf({
      docCode: doc.docCode,
      docType: doc.docType,
      orderCode: doc.docType === "ORDER_INVOICE" ? (payload.orderCode ?? doc.referenceId) : undefined,
      title:
        doc.docType === "BUILD_QUOTE"
          ? `Báo giá cấu hình ${payload.segment ?? "Build PC"}`
          : `Hóa đơn điện tử — Đơn hàng ${payload.orderCode ?? doc.referenceId}`,
      subtitle:
        doc.docType === "BUILD_QUOTE"
          ? `Chứng từ lưu trữ · ${items.length} hạng mục`
          : `Mã đơn hàng: ${payload.orderCode ?? doc.referenceId}`,
      customerName: doc.user?.fullName ?? "Khách hàng TechForge",
      customerEmail: doc.user?.email,
      subtotal: totalAmount,
      totalAmount,
      payloadHash: doc.payloadHash,
      digitalSignature: doc.digitalSignature,
      verifyUrl,
      createdAtIso: doc.createdAt.toISOString(),
      items,
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${doc.docCode}.pdf"`,
        "X-Document-Code": doc.docCode,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[PDF Download Error]", err);
    return apiServerError("Không thể tái tạo file PDF lúc này.");
  }
}
