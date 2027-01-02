import type { NextRequest } from "next/server";
import { z } from "zod";
import type { OrderStatus, PaymentMethod, Prisma } from "@/generated/prisma/client";
import {
  apiForbidden,
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { requireRole } from "@/lib/auth";
import { STAFF_ALLOWED_TRANSITIONS } from "@/lib/order-status";
import prisma from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";

const ORDER_STATUSES = ["PENDING", "CONFIRMED", "SHIPPING", "COMPLETED", "CANCELLED"] as const;
const PAYMENT_METHODS = ["VNPAY", "VIETQR", "INSTALLMENT", "COD"] as const;

const patchOrderSchema = z.object({
  id: z.string().min(1),
  status: z.enum(ORDER_STATUSES),
  reason: z.string().trim().max(400).optional(),
  override: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  const { user, response } = await requireRole(
    request,
    ["STAFF", "ADMIN"],
    "/api/admin/operations/orders",
  );
  if (response) return response;

  try {
    const sp = request.nextUrl.searchParams;
    const status = sp.get("status")?.trim().toUpperCase() ?? "ALL";
    const paymentMethod = sp.get("paymentMethod")?.trim().toUpperCase() ?? "ALL";
    const q = sp.get("q")?.trim() ?? "";
    const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(sp.get("pageSize") ?? 12) || 12));

    const where: Prisma.OrderWhereInput = {};
    if (status && status !== "ALL" && ORDER_STATUSES.includes(status as OrderStatus)) {
      where.status = status as OrderStatus;
    }
    if (
      paymentMethod &&
      paymentMethod !== "ALL" &&
      PAYMENT_METHODS.includes(paymentMethod as PaymentMethod)
    ) {
      where.payments = { some: { paymentMethod: paymentMethod as PaymentMethod } };
    }
    if (q) {
      where.OR = [
        { orderCode: { contains: q } },
        { province: { contains: q } },
        { user: { fullName: { contains: q } } },
        { user: { phone: { contains: q } } },
        { user: { email: { contains: q } } },
      ];
    }

    const [total, orders, groupedCounts] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: {
          user: { select: { fullName: true, email: true, phone: true } },
          payments: { orderBy: { createdAt: "desc" }, take: 1 },
          pcBuild: { select: { id: true, name: true, shareCode: true } },
          _count: { select: { items: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.order.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
    ]);

    const statusCounts: Record<string, number> = {
      ALL: 0,
      PENDING: 0,
      CONFIRMED: 0,
      SHIPPING: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };
    for (const row of groupedCounts) {
      statusCounts[row.status] = row._count._all;
      statusCounts.ALL += row._count._all;
    }

    return apiSuccess({
      role: user.role,
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      statusCounts,
      orders: orders.map((o) => ({
        id: o.id,
        orderCode: o.orderCode,
        status: o.status,
        totalAmount: Number(o.totalAmount),
        province: o.province,
        distanceKm: Number(o.distanceKm),
        customerName: o.user.fullName,
        customerPhone: o.user.phone,
        customerEmail: o.user.email,
        isBuildPc: Boolean(o.pcBuildId),
        buildShareCode: o.pcBuild?.shareCode ?? null,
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
  const { user, response } = await requireRole(
    request,
    ["STAFF", "ADMIN"],
    "/api/admin/operations/orders",
  );
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = patchOrderSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Trạng thái đơn không hợp lệ.", parsed.error.issues, 400);
    }

    const order = await prisma.order.findUnique({
      where: { id: parsed.data.id },
      include: {
        items: { include: { product: { select: { id: true, sku: true, stock: true } } } },
        payments: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!order) return apiNotFound("Không tìm thấy đơn hàng.");

    const fromStatus = order.status;
    const toStatus = parsed.data.status;
    if (fromStatus === toStatus) {
      return apiSuccess({ id: order.id, status: toStatus, unchanged: true });
    }

    const isAllowedNormal = STAFF_ALLOWED_TRANSITIONS[fromStatus].includes(toStatus);
    const isAdminOverride = Boolean(parsed.data.override) && user.role === "ADMIN";

    if (!isAllowedNormal && !isAdminOverride) {
      if (user.role === "STAFF") {
        await recordAuditLog({
          userId: user.id,
          role: user.role,
          action: "ORDER_INVALID_TRANSITION",
          targetResource: `/api/admin/operations/orders/${order.id}`,
          request,
          status: "WARNING",
          details: `STAFF cố chuyển trái quy trình đơn ${order.orderCode}: ${fromStatus} → ${toStatus}`,
        });
        return apiForbidden(
          `Không thể chuyển đơn từ "${fromStatus}" sang "${toStatus}". Chỉ Admin mới được điều chỉnh ngoại lệ.`,
        );
      }
      return apiValidationError(
        `Chuyển trạng thái ${fromStatus} → ${toStatus} là ngoại lệ. Vui lòng bật xác nhận điều chỉnh ngoại lệ của Admin kèm lý do.`,
        undefined,
        400,
      );
    }

    if (toStatus === "CANCELLED" && !parsed.data.reason?.trim()) {
      return apiValidationError("Vui lòng nhập lý do hủy đơn hàng.", undefined, 400);
    }
    if (isAdminOverride && !parsed.data.reason?.trim()) {
      return apiValidationError("Admin điều chỉnh ngoại lệ bắt buộc ghi rõ lý do.", undefined, 400);
    }

    const reasonClean = parsed.data.reason ? sanitizeText(parsed.data.reason) : "";

    const updated = await prisma.$transaction(async (tx) => {
      // Nếu chuyển sang CANCELLED từ trạng thái chưa hủy → hoàn tồn kho + đánh dấu payment PENDING -> FAILED
      if (toStatus === "CANCELLED" && fromStatus !== "CANCELLED") {
        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
        await tx.payment.updateMany({
          where: { orderId: order.id, paymentStatus: "PENDING" },
          data: { paymentStatus: "FAILED" },
        });
      }

      // Nếu Admin khôi phục đơn TỪ CANCELLED về trạng thái hoạt động → kiểm tra & trừ lại tồn kho
      if (fromStatus === "CANCELLED" && toStatus !== "CANCELLED") {
        for (const item of order.items) {
          const current = await tx.product.findUnique({
            where: { id: item.productId },
            select: { stock: true, sku: true },
          });
          if (!current || current.stock < item.quantity) {
            throw new Error(
              `INSUFFICIENT_STOCK:${current?.sku ?? item.product.sku}`,
            );
          }
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { decrement: item.quantity } },
          });
        }
      }

      return tx.order.update({
        where: { id: order.id },
        data: { status: toStatus },
      });
    });

    const auditAction = isAdminOverride
      ? "ORDER_OVERRIDE_ADMIN"
      : toStatus === "CANCELLED"
        ? "ORDER_CANCELLED"
        : "ORDER_STATUS_UPDATED";

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: auditAction,
      targetResource: `/api/admin/operations/orders/${order.id}`,
      request,
      status: toStatus === "CANCELLED" || isAdminOverride ? "WARNING" : "SUCCESS",
      details: `${isAdminOverride ? "[ADMIN OVERRIDE] " : ""}Đơn ${order.orderCode}: ${fromStatus} → ${updated.status}${reasonClean ? ` · Lý do: ${reasonClean}` : ""}`,
    });

    return apiSuccess({
      id: updated.id,
      orderCode: updated.orderCode,
      status: updated.status,
      stockRefunded: toStatus === "CANCELLED" && fromStatus !== "CANCELLED",
    });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("INSUFFICIENT_STOCK:")) {
      const sku = err.message.split(":")[1] ?? "";
      return apiValidationError(
        `Không đủ tồn kho để khôi phục đơn cho mã SKU ${sku}.`,
        undefined,
        409,
      );
    }
    return apiServerError("Không thể cập nhật trạng thái đơn hàng.");
  }
}
