import type { NextRequest } from "next/server";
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
import prisma from "@/lib/prisma";
import { generateTxnRef, getClientIp, verifySameOrigin } from "@/lib/security";
import { createVnpayPaymentUrl } from "@/lib/vnpay";

const schema = z.object({
  orderId: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) return apiForbidden("Origin không hợp lệ.");
    const user = await getSessionUser(request);
    if (!user) return apiUnauthorized();

    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return apiValidationError("Thiếu mã đơn hàng.", parsed.error.issues, 400);

    const order = await prisma.order.findFirst({
      where: { OR: [{ id: parsed.data.orderId }, { orderCode: parsed.data.orderId }] },
      include: { payments: { orderBy: { createdAt: "desc" } } },
    });
    if (!order) return apiNotFound("Không tìm thấy đơn hàng.");
    if (order.userId !== user.id && user.role === "CUSTOMER") return apiForbidden();

    const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin).replace(/\/+$/, "");
    const returnUrl = `${baseUrl}/api/payments/vnpay/return`;
    const txnRef = order.payments[0]?.transactionRef || generateTxnRef();

    const { url, secureHash, isDevSandbox } = createVnpayPaymentUrl({
      txnRef,
      amountVnd: Number(order.totalAmount),
      orderInfo: `Thanh toan don hang ${order.orderCode}`,
      ipAddress: getClientIp(request),
      returnUrl,
    });

    if (order.payments[0]) {
      await prisma.payment.update({
        where: { id: order.payments[0].id },
        data: { transactionRef: txnRef, vnpSecureHash: secureHash, paymentMethod: "VNPAY" },
      });
    } else {
      await prisma.payment.create({
        data: {
          orderId: order.id,
          paymentMethod: "VNPAY",
          amount: order.totalAmount,
          transactionRef: txnRef,
          vnpSecureHash: secureHash,
          paymentStatus: "PENDING",
        },
      });
    }

    // URL giả lập để demo nhanh khi không truy cập được cổng VNPay thật
    const simulatorSuccessUrl = `${returnUrl}?vnp_TxnRef=${encodeURIComponent(txnRef)}&vnp_ResponseCode=00&vnp_Amount=${Math.round(Number(order.totalAmount) * 100)}&sim=success`;
    const simulatorFailUrl = `${returnUrl}?vnp_TxnRef=${encodeURIComponent(txnRef)}&vnp_ResponseCode=24&vnp_Amount=${Math.round(Number(order.totalAmount) * 100)}&sim=fail`;

    return apiSuccess({
      paymentUrl: url,
      txnRef,
      isDevSandbox,
      simulatorSuccessUrl,
      simulatorFailUrl,
    });
  } catch {
    return apiServerError("Không thể khởi tạo URL thanh toán VNPay.");
  }
}
