import { z } from "zod";
import {
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import prisma from "@/lib/prisma";
import { enforceCsrfOrigin } from "@/lib/security";
import { getClientMeta } from "@/lib/security-log";
import { buildVnpayPaymentUrl, isVnpayConfigured } from "@/lib/vnpay";

const createVnpaySchema = z.object({
  orderCode: z.string().min(3),
  bankCode: z.string().max(20).optional(),
});

export async function POST(request: Request) {
  try {
    const csrfError = await enforceCsrfOrigin(request);
    if (csrfError) return csrfError;

    const body = await request.json().catch(() => null);
    const parsed = createVnpaySchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Thiếu mã đơn hàng để tạo thanh toán.");
    }

    const order = await prisma.order.findUnique({
      where: { orderCode: parsed.data.orderCode },
      include: { payments: { orderBy: { createdAt: "desc" }, take: 1 } },
    });

    if (!order || order.payments.length === 0) {
      return apiNotFound("Không tìm thấy đơn hàng hoặc phiên thanh toán.");
    }

    const payment = order.payments[0];
    const amountVnd = Number(payment.amount);

    if (!isVnpayConfigured()) {
      return apiSuccess({
        demoMode: true,
        orderCode: order.orderCode,
        txnRef: payment.txnRef,
        amount: amountVnd,
        message:
          "Chưa cấu hình VNPAY_TMN_CODE / VNPAY_HASH_SECRET — đang kích hoạt Chế độ Demo Checkout.",
      });
    }

    const clientMeta = getClientMeta(request);
    const paymentUrl = buildVnpayPaymentUrl({
      txnRef: payment.txnRef,
      amountVnd,
      orderInfo: `Thanh toan don hang ${order.orderCode}`,
      ipAddress: clientMeta.ipAddress || "127.0.0.1",
      bankCode: parsed.data.bankCode,
    });

    return apiSuccess({
      demoMode: false,
      orderCode: order.orderCode,
      txnRef: payment.txnRef,
      amount: amountVnd,
      paymentUrl,
    });
  } catch (error) {
    console.error("[POST /api/payment/vnpay/create]", error);
    return apiServerError();
  }
}
