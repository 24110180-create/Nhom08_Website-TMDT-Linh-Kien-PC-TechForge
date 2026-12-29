import type { NextRequest } from "next/server";
import { apiNotFound, apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import prisma from "@/lib/prisma";
import { verifyDigitalDocument } from "@/lib/signature";

export async function GET(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get("code")?.trim().toUpperCase();
    if (!code) {
      return apiValidationError("Vui lòng nhập mã chứng từ (QT-/INV-) hoặc mã đơn hàng (TFO-).", undefined, 400);
    }

    let doc = await prisma.digitalDocument.findUnique({
      where: { docCode: code },
      include: {
        user: { select: { fullName: true } },
      },
    });

    let linkedOrderCode: string | null = null;

    // Cho phép tra cứu thẳng bằng mã đơn hàng TFO-...
    if (!doc && code.startsWith("TFO-")) {
      const order = await prisma.order.findUnique({
        where: { orderCode: code },
        select: { id: true, orderCode: true },
      });
      if (order) {
        linkedOrderCode = order.orderCode;
        doc = await prisma.digitalDocument.findFirst({
          where: { docType: "ORDER_INVOICE", referenceId: order.id },
          orderBy: { createdAt: "desc" },
          include: { user: { select: { fullName: true } } },
        });
      }
      if (!doc) {
        return apiNotFound(
          order
            ? `Đơn hàng "${code}" chưa có hóa đơn điện tử INV-... được phát hành.`
            : `Không tìm thấy đơn hàng hoặc chứng từ với mã "${code}".`,
        );
      }
    }

    if (!doc) {
      return apiNotFound(`Không tìm thấy chứng từ với mã "${code}".`);
    }

    if (!linkedOrderCode && doc.docType === "ORDER_INVOICE") {
      const order = await prisma.order.findUnique({
        where: { id: doc.referenceId },
        select: { orderCode: true },
      });
      linkedOrderCode = order?.orderCode ?? null;
    }

    const verification = verifyDigitalDocument({
      payload: doc.payloadJson,
      storedHash: doc.payloadHash,
      storedSignature: doc.digitalSignature,
    });

    if (!verification.isAuthentic) {
      await recordAuditLog({
        action: "DOCUMENT_TAMPER_DETECTED",
        targetResource: `/api/documents/verify?code=${doc.docCode}`,
        request,
        status: "WARNING",
        details: `Phát hiện chứng từ ${doc.docCode} không khớp chữ ký số SHA-256 / HMAC-SHA256!`,
      });
    }

    return apiSuccess({
      docCode: doc.docCode,
      docType: doc.docType,
      referenceId: doc.referenceId,
      linkedOrderCode,
      ownerName: doc.user?.fullName ?? "Khách hàng Build PC",
      createdAt: doc.createdAt.toISOString(),
      payloadJson: doc.payloadJson,
      storedHash: doc.payloadHash,
      computedHash: verification.computedHash,
      storedSignature: doc.digitalSignature,
      hashValid: verification.hashValid,
      signatureValid: verification.signatureValid,
      isAuthentic: verification.isAuthentic,
    });
  } catch {
    return apiServerError("Không thể xác thực chứng từ lúc này.");
  }
}
