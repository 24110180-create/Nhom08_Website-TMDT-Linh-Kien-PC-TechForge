import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiForbidden,
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { generateVnpayTxnRef, getClientIp } from "@/lib/security";
import { buildVnpayPaymentUrl } from "@/lib/vnpay";

const vnpayCreateSchema = z.object({
  orderId: z.string().optional(),
  orderCode: z.string().optional(),
  simulateBadChecksum: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = vnpayCreateSchema.safeParse(body);
    if (!parsed.success || (!parsed.data.orderId && !parsed.data.orderCode)) {
      return apiValidationError("Vui lòng truyền orderId hoặc orderCode.");
    }

    const order = await prisma.order.findFirst({
      where: parsed.data.orderId
        ? { id: parsed.data.orderId }
        : { orderCode: parsed.data.orderCode },
      include: { payments: { orderBy: { createdAt: "desc" }, take: 1 } },
    });

    if (!order) {
      return apiNotFound("Không tìm thấy đơn hàng.");
    }

    const user = await getCurrentUser(request);
    if (
      user &&
      user.role === "CUSTOMER" &&
      order.userId &&
      order.userId !== user.id
    ) {
      return apiForbidden("Bạn không có quyền tạo thanh toán cho đơn hàng này.");
    }

    if (order.status === "CANCELLED") {
      return apiValidationError("Đơn hàng đã bị hủy, không thể thanh toán.");
    }

    const latestPayment = order.payments[0];
    if (latestPayment?.status === "SUCCESS") {
      return apiValidationError("Đơn hàng này đã được thanh toán thành công trước đó.");
    }

    const txnRef =
      latestPayment?.status === "PENDING" ? latestPayment.txnRef : generateVnpayTxnRef();

    if (!latestPayment || latestPayment.status !== "PENDING") {
      await prisma.payment.create({
        data: {
          orderId: order.id,
          txnRef,
          amount: order.totalAmount,
          status: "PENDING",
          checksumValid: false,
        },
      });
    }

    const vnpayResult = buildVnpayPaymentUrl({
      txnRef,
      amountVnd: Number(order.totalAmount),
      orderInfo: `Thanh toan don hang ${order.orderCode}`,
      ipAddr: getClientIp(request),
      simulateBadChecksum: parsed.data.simulateBadChecksum,
    });

    return apiSuccess({
      orderId: order.id,
      orderCode: order.orderCode,
      txnRef: vnpayResult.txnRef,
      mode: vnpayResult.mode,
      paymentUrl: vnpayResult.paymentUrl,
    });
  } catch {
    return apiServerError("Không thể khởi tạo URL thanh toán VNPay.");
  }
}
