import type { NextRequest } from "next/server";
import { apiNotFound, apiServerError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { response } = await requireRole(
    request,
    ["ADMIN"],
    "/api/admin/users/[id]",
  );
  if (response) return response;

  try {
    const { id } = await context.params;
    const now = Date.now();

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        failedLoginAttempts: true,
        lockedUntil: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { orders: true, pcBuilds: true } },
        orders: {
          orderBy: { createdAt: "desc" },
          take: 5,
          include: {
            payments: { orderBy: { createdAt: "desc" }, take: 1 },
          },
        },
        pcBuilds: {
          orderBy: { createdAt: "desc" },
          take: 5,
          include: { _count: { select: { items: true } } },
        },
      },
    });

    if (!user) return apiNotFound("Không tìm thấy tài khoản.");

    const [spendAgg, ordersHandled, stockUpdates, productsCreated, auditLogs] =
      await Promise.all([
        prisma.order.aggregate({
          where: { userId: user.id, status: { not: "CANCELLED" } },
          _sum: { totalAmount: true },
        }),
        prisma.auditLog.count({
          where: {
            userId: user.id,
            action: { in: ["ORDER_STATUS_UPDATED", "ORDER_CANCELLED", "ORDER_OVERRIDE_ADMIN"] },
          },
        }),
        prisma.auditLog.count({
          where: {
            userId: user.id,
            action: {
              in: [
                "PRODUCT_STOCK_UPDATED",
                "PRODUCT_STOCK_RESTOCKED",
                "PRODUCT_PRICE_UPDATED",
                "PRODUCT_SPECS_UPDATED",
              ],
            },
          },
        }),
        prisma.auditLog.count({
          where: { userId: user.id, action: "PRODUCT_CREATED" },
        }),
        prisma.auditLog.findMany({
          where: {
            OR: [
              { userId: user.id },
              { targetResource: { contains: `/api/admin/users/${user.id}` } },
            ],
          },
          include: { user: { select: { fullName: true } } },
          orderBy: { createdAt: "desc" },
          take: 20,
        }),
      ]);

    const isLocked = Boolean(user.lockedUntil && user.lockedUntil.getTime() > now);

    return apiSuccess({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
        failedLoginAttempts: user.failedLoginAttempts,
        lockedUntil: user.lockedUntil?.toISOString() ?? null,
        isLocked,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
        ordersCount: user._count.orders,
        buildsCount: user._count.pcBuilds,
        totalSpend: Number(spendAgg._sum.totalAmount ?? 0),
        staffMetrics: {
          ordersHandled,
          stockUpdates,
          productsCreated,
        },
        recentOrders: user.orders.map((o) => ({
          id: o.id,
          orderCode: o.orderCode,
          status: o.status,
          totalAmount: Number(o.totalAmount),
          province: o.province,
          paymentMethod: o.payments[0]?.paymentMethod ?? null,
          paymentStatus: o.payments[0]?.paymentStatus ?? null,
          createdAt: o.createdAt.toISOString(),
        })),
        recentBuilds: user.pcBuilds.map((b) => ({
          id: b.id,
          shareCode: b.shareCode,
          name: b.name,
          segment: b.segment,
          totalPrice: Number(b.totalPrice),
          isCompatible: b.isCompatible,
          itemCount: b._count.items,
          createdAt: b.createdAt.toISOString(),
        })),
        auditLogs: auditLogs.map((l) => ({
          id: l.id,
          action: l.action,
          role: l.role,
          actorName: l.user?.fullName ?? "Hệ thống",
          status: l.status,
          details: l.details,
          createdAt: l.createdAt.toISOString(),
        })),
      },
    });
  } catch {
    return apiServerError("Không thể tải chi tiết tài khoản.");
  }
}
