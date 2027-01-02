import type { NextRequest } from "next/server";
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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getSessionUser(request);
    if (!user) return apiUnauthorized();

    const { id } = await context.params;
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      include: {
        items: {
          include: {
            product: { select: { id: true, sku: true, name: true, slug: true, imageUrl: true } },
          },
        },
        payments: true,
        voucher: { select: { code: true } },
      },
    });
    if (!order) return apiNotFound("Không tìm thấy đơn hàng.");
    if (order.userId !== user.id && user.role === "CUSTOMER") {
      return apiForbidden("Bạn không có quyền xem đơn hàng này.");
    }

    return apiSuccess({
      order: {
        ...order,
        subtotal: Number(order.subtotal),
        discountAmount: Number(order.discountAmount),
        shippingFee: Number(order.shippingFee),
        totalAmount: Number(order.totalAmount),
        distanceKm: Number(order.distanceKm),
        items: order.items.map((it) => ({
          ...it,
          unitPrice: Number(it.unitPrice),
          costPriceSnapshot: user.role === "ADMIN" ? Number(it.costPriceSnapshot) : undefined,
        })),
        payments: order.payments.map((p) => ({
          ...p,
          amount: Number(p.amount),
          monthlyPayment: p.monthlyPayment ? Number(p.monthlyPayment) : null,
        })),
      },
    });
  } catch {
    return apiServerError("Không thể tải chi tiết đơn hàng.");
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getSessionUser(request);
    if (!user) return apiUnauthorized();

    const { id } = await context.params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!order) return apiNotFound("Không tìm thấy đơn hàng.");
    if (order.userId !== user.id && user.role === "CUSTOMER") {
      return apiForbidden();
    }
    if (order.status !== "PENDING") {
      return apiValidationError("Chỉ có thể hủy đơn hàng khi đang ở trạng thái PENDING.", undefined, 400);
    }

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: { status: "CANCELLED" },
      });
      for (const it of order.items) {
        await tx.product.update({
          where: { id: it.productId },
          data: { stock: { increment: it.quantity } },
        });
      }
    });

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: "ORDER_CANCELLED_BY_USER",
      targetResource: `/api/orders/${order.id}`,
      request,
      status: "WARNING",
      details: `Hủy đơn hàng ${order.orderCode} và hoàn tồn kho`,
    });

    return apiSuccess({ cancelled: true, orderId: order.id });
  } catch {
    return apiServerError("Không thể hủy đơn hàng.");
  }
}
