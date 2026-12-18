import { z } from "zod";
import {
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import prisma from "@/lib/prisma";
import { enforceCsrfOrigin } from "@/lib/security";
import { recordSecurityLog } from "@/lib/security-log";
import { verifyVnpaySignature } from "@/lib/vnpay";

const demoPaySchema = z.object({
  orderCode: z.string().min(3),
  simulateChecksumError: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const csrfError = await enforceCsrfOrigin(request);
    if (csrfError) return csrfError;

    const body = await request.json().catch(() => null);
    const parsed = demoPaySchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Thiếu mã đơn hàng.");
    }

    const order = await prisma.order.findUnique({
      where: { orderCode: parsed.data.orderCode },
      include: { payments: { orderBy: { createdAt: "desc" }, take: 1 } },
    });

    if (!order || order.payments.length === 0) {
      return apiNotFound("Không tìm thấy đơn hàng.");
    }

    const payment = order.payments[0];

    if (parsed.data.simulateChecksumError) {
      const check = verifyVnpaySignature(
        {
          vnp_TxnRef: payment.txnRef,
          vnp_Amount: String(Math.round(Number(payment.amount) * 100)),
          vnp_ResponseCode: "00",
          vnp_SecureHash: "deadbeef_tampered_checksum_invalid_signature",
        },
        "DEMO_HASH_SECRET",
      );

      await recordSecurityLog({
        userId: order.userId,
        eventType: "INVALID_PAYMENT_CHECKSUM",
        severity: "CRITICAL",
        request,
        details: {
          mode: "DEMO_SECURITY_TEST",
          orderCode: order.orderCode,
          txnRef: payment.txnRef,
          signatureValid: check.isValid,
          receivedHash: check.receivedHash,
        },
      });

      return apiValidationError(
        "CẢNH BÁO BẢO MẬT: Phát hiện sai chữ ký checksum VNPay (INVALID_PAYMENT_CHECKSUM). Đã từ chối cập nhật đơn hàng và ghi vào SecurityLog!",
      );
    }

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "SUCCESS",
          checksumValid: true,
          responseCode: "00",
          bankCode: "NCB-DEMO",
          vnpTransactionNo: `DEMO${Date.now().toString().slice(-8)}`,
          paidAt: new Date(),
        },
      }),
      prisma.order.update({
        where: { id: order.id },
        data: { status: "CONFIRMED" },
      }),
    ]);

    return apiSuccess({
      paid: true,
      orderCode: order.orderCode,
      txnRef: payment.txnRef,
      status: "CONFIRMED",
    });
  } catch (error) {
    console.error("[POST /api/payment/demo]", error);
    return apiServerError();
  }
}
