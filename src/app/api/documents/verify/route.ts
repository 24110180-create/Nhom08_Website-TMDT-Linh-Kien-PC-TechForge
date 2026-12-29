import type { NextRequest } from "next/server";
import { apiNotFound, apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import prisma from "@/lib/prisma";
import { verifyDigitalDocument } from "@/lib/signature";

export async function GET(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get("code")?.trim().toUpperCase();
    if (!code) {
      return apiValidationError("Vui lòng nhập mã chứng từ cần xác thực.", undefined, 400);
    }

    const doc = await prisma.digitalDocument.findUnique({
      where: { docCode: code },
      include: {
        user: { select: { fullName: true } },
      },
    });

    if (!doc) {
      return apiNotFound(`Không tìm thấy chứng từ với mã "${code}".`);
    }

    const verification = verifyDigitalDocument({
      payload: doc.payloadJson,
      storedHash: doc.payloadHash,
      storedSignature: doc.digitalSignature,
    });

    if (!verification.isAuthentic) {
      await recordAuditLog({
        action: "DOCUMENT_TAMPER_DETECTED",
        targetResource: `/api/documents/verify?code=${code}`,
        request,
        status: "WARNING",
        details: `Phát hiện chứng từ ${code} không khớp chữ ký số SHA-256 / HMAC-SHA256!`,
      });
    }

    return apiSuccess({
      docCode: doc.docCode,
      docType: doc.docType,
      referenceId: doc.referenceId,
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
