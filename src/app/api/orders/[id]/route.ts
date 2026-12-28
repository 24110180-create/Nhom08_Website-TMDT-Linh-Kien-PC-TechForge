import type { NextRequest } from "next/server";
import { z } from "zod";
import { OrderStatus } from "@/generated/prisma/client";
import {
  apiForbidden,
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { requireAuth, requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { sanitizeNullableText } from "@/lib/security";
import { recordSecurityEvent } from "@/lib/security-log";

const updateOrderSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  note: z.string().max(500).optional().nullable(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth(request);
    if (auth.response) return auth.response;

    const { id } = await params;
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, sku: true, name: true, slug: true, imageUrl: true },
            },
          },
        },
        payments: true,
      },
    });

    if (!order) {
      return apiNotFound("Không tìm thấy đơn hàng.");
    }

    const user = auth.user;
    const isStaffOrAdmin = user.role === "STAFF" || user.role === "ADMIN";
    if (!isStaffOrAdmin && order.userId !== user.id) {
      await recordSecurityEvent({
        userId: user.id,
        eventType: "UNAUTHORIZED_RBAC_ACCESS",
        severity: "HIGH",
        request,
        details: { reason: "IDOR_ORDER_READ_ATTEMPT", orderId: order.id },
      });
      return apiForbidden("Bạn không có quyền xem đơn hàng của người khác.");
    }

    return apiSuccess({
      order: {
        ...order,
        totalAmount: Number(order.totalAmount),
        items: order.items.map((i) => ({
          id: i.id,
          productId: i.productId,
          quantity: i.quantity,
          unitPrice: Number(i.unitPrice),
          ...(isStaffOrAdmin ? { unitCost: Number(i.unitCost) } : {}),
          product: i.product,
        })),
        payments: order.payments.map((p) => ({
          ...p,
          amount: Number(p.amount),
        })),
      },
    });
  } catch {
    return apiServerError("Không thể tải thông tin đơn hàng.");
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireRole(request, ["STAFF", "ADMIN"], {
      path: "/api/orders/[id]",
    });
    if (auth.response) return auth.response;

    const { id } = await params;
    const body = await request.json().catch(() => null);
    const parsed = updateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Trạng thái đơn hàng không hợp lệ.", parsed.error.issues, 400);
    }

    const existing = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      include: { items: true },
    });
    if (!existing) {
      return apiNotFound("Không tìm thấy đơn hàng.");
    }

    const nextStatus = parsed.data.status;
    const shouldRestoreStock =
      existing.status !== OrderStatus.CANCELLED && nextStatus === OrderStatus.CANCELLED;

    const updated = await prisma.$transaction(async (tx) => {
      if (shouldRestoreStock) {
        for (const item of existing.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stockQty: { increment: item.quantity } },
          });
        }
      }

      return tx.order.update({
        where: { id: existing.id },
        data: {
          status: nextStatus,
          ...(parsed.data.note !== undefined
            ? { note: sanitizeNullableText(parsed.data.note) }
            : {}),
        },
        include: {
          items: {
            include: {
              product: {
                select: { id: true, sku: true, name: true, slug: true, imageUrl: true },
              },
            },
          },
          payments: true,
        },
      });
    });

    return apiSuccess({
      order: {
        ...updated,
        totalAmount: Number(updated.totalAmount),
        items: updated.items.map((i) => ({
          ...i,
          unitPrice: Number(i.unitPrice),
          unitCost: Number(i.unitCost),
        })),
        payments: updated.payments.map((p) => ({
          ...p,
          amount: Number(p.amount),
        })),
      },
      stockRestored: shouldRestoreStock,
    });
  } catch {
    return apiServerError("Không thể cập nhật trạng thái đơn hàng.");
  }
}
