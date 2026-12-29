import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

const patchOrderSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "CONFIRMED", "SHIPPING", "COMPLETED", "CANCELLED"]),
});

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["STAFF", "ADMIN"], "/api/admin/operations/orders");
  if (response) return response;

  try {
    const status = request.nextUrl.searchParams.get("status")?.toUpperCase() ?? "";
    const q = request.nextUrl.searchParams.get("q")?.trim().toLowerCase() ?? "";

    const orders = await prisma.order.findMany({
      where:
        status && status !== "ALL"
          ? { status: status as "PENDING" | "CONFIRMED" | "SHIPPING" | "COMPLETED" | "CANCELLED" }
          : undefined,
      include: {
        user: { select: { fullName: true, email: true } },
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    const filtered = q
      ? orders.filter(
          (o) =>
            o.orderCode.toLowerCase().includes(q) ||
            o.user.fullName.toLowerCase().includes(q) ||
            o.province.toLowerCase().includes(q),
        )
      : orders;

    return apiSuccess({
      orders: filtered.map((o) => ({
        id: o.id,
        orderCode: o.orderCode,
        status: o.status,
        totalAmount: Number(o.totalAmount),
        province: o.province,
        distanceKm: Number(o.distanceKm),
        customerName: o.user.fullName,
        customerEmail: o.user.email,
        itemCount: o._count.items,
        paymentMethod: o.payments[0]?.paymentMethod ?? null,
        paymentStatus: o.payments[0]?.paymentStatus ?? null,
        createdAt: o.createdAt.toISOString(),
      })),
    });
  } catch {
    return apiServerError("Không thể tải danh sách đơn hàng.");
  }
}

export async function PATCH(request: NextRequest) {
  const { user, response } = await requireRole(request, ["STAFF", "ADMIN"], "/api/admin/operations/orders");
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = patchOrderSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Trạng thái đơn không hợp lệ.", parsed.error.issues, 400);
    }

    const order = await prisma.order.findUnique({ where: { id: parsed.data.id } });
    if (!order) return apiNotFound("Không tìm thấy đơn hàng.");

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { status: parsed.data.status },
    });

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: "ORDER_STATUS_UPDATED",
      targetResource: `/api/admin/operations/orders/${order.id}`,
      request,
      status: "SUCCESS",
      details: `Duyệt đơn ${order.orderCode}: ${order.status} → ${updated.status}`,
    });

    return apiSuccess({ id: updated.id, status: updated.status });
  } catch {
    return apiServerError("Không thể cập nhật trạng thái đơn hàng.");
  }
}
