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
import { recordAuditLog } from "@/lib/audit";
import { getSessionUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { verifySameOrigin } from "@/lib/security";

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

    await prisma.$transaction(async (tx) => {
      if (order.payments[0]) {
        await tx.payment.update({
          where: { id: order.payments[0].id },
          data: { paymentMethod: "VIETQR", paymentStatus: "PAID", paidAt: new Date() },
        });
      }
      await tx.order.update({
        where: { id: order.id },
        data: { status: "CONFIRMED" },
      });
    });

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: "VIETQR_DEMO_CONFIRMED",
      targetResource: "/api/payments/vietqr/confirm",
      request,
      status: "SUCCESS",
      details: `Xác nhận thanh toán VietQR mô phỏng cho đơn ${order.orderCode}`,
    });

    return apiSuccess({ paid: true, orderCode: order.orderCode });
  } catch {
    return apiServerError("Không thể xác nhận thanh toán VietQR.");
  }
}
