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
import {
  RETURN_ALLOWED_TRANSITIONS,
  type ReturnStatusKey,
} from "@/lib/order-status";
import prisma from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";

const patchReturnSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "INSPECTING", "APPROVED", "COMPLETED", "REJECTED"]),
  staffNote: z.string().trim().max(800).optional(),
  restock: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  const { response } = await requireRole(
    request,
    ["STAFF", "ADMIN"],
    "/api/admin/operations/returns",
  );
  if (response) return response;

  try {
    const sp = request.nextUrl.searchParams;
    const status = sp.get("status")?.trim().toUpperCase() || "ALL";
    const q = sp.get("q")?.trim() || "";

    const where = {
      ...(status && status !== "ALL"
        ? { status: status as ReturnStatusKey }
        : {}),
      ...(q
        ? {
            OR: [
              { rmaCode: { contains: q } },
              { order: { orderCode: { contains: q } } },
              { user: { fullName: { contains: q } } },
              { user: { email: { contains: q } } },
              { orderItem: { product: { sku: { contains: q } } } },
              { orderItem: { product: { name: { contains: q } } } },
            ],
          }
        : {}),
    };

    const [rows, statusGroups] = await Promise.all([
      prisma.returnRequest.findMany({
        where,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { fullName: true, email: true, phone: true } },
          resolvedBy: { select: { fullName: true, role: true } },
          order: { select: { orderCode: true, province: true } },
          orderItem: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  sku: true,
                  imageUrl: true,
                  stock: true,
                  category: { select: { code: true } },
                },
              },
            },
          },
        },
        take: 100,
      }),
      prisma.returnRequest.groupBy({
        by: ["status"],
        _count: { id: true },
      }),
    ]);

    const statusCounts: Record<string, number> = {
      ALL: 0,
      PENDING: 0,
      INSPECTING: 0,
      APPROVED: 0,
      COMPLETED: 0,
      REJECTED: 0,
    };
    for (const g of statusGroups) {
      statusCounts[g.status] = g._count.id;
      statusCounts.ALL += g._count.id;
    }

    return apiSuccess({
      items: rows.map((r) => ({
        id: r.id,
        rmaCode: r.rmaCode,
        orderId: r.orderId,
        orderCode: r.order.orderCode,
        province: r.order.province,
        customerName: r.user.fullName,
        customerEmail: r.user.email,
        customerPhone: r.user.phone,
        type: r.type,
        reason: r.reason,
        quantity: r.quantity,
        refundAmount: Number(r.refundAmount),
        customerNote: r.customerNote,
        status: r.status,
        staffNote: r.staffNote,
        restocked: r.restocked,
        resolvedByName: r.resolvedBy?.fullName ?? null,
        resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
        product: {
          id: r.orderItem.product.id,
          name: r.orderItem.product.name,
          sku: r.orderItem.product.sku,
          imageUrl: r.orderItem.product.imageUrl,
          stock: r.orderItem.product.stock,
          categoryCode: r.orderItem.product.category.code,
        },
      })),
      statusCounts,
    });
  } catch {
    return apiServerError("Không thể tải danh sách yêu cầu đổi/trả.");
  }
}

export async function PATCH(request: NextRequest) {
  const { user, response } = await requireRole(
    request,
    ["STAFF", "ADMIN"],
    "/api/admin/operations/returns",
  );
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = patchReturnSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message ?? "Dữ liệu cập nhật RMA không hợp lệ.",
        parsed.error.issues,
        400,
      );
    }

    const { id, status: nextStatus, staffNote, restock } = parsed.data;
    const existing = await prisma.returnRequest.findUnique({
      where: { id },
      include: {
        order: { select: { orderCode: true } },
        orderItem: { include: { product: { select: { id: true, sku: true } } } },
      },
    });

    if (!existing) {
      return apiNotFound("Không tìm thấy yêu cầu đổi/trả.");
    }

    if (existing.status !== nextStatus) {
      const allowed = RETURN_ALLOWED_TRANSITIONS[existing.status as ReturnStatusKey] ?? [];
      if (user.role !== "ADMIN" && !allowed.includes(nextStatus)) {
        return apiValidationError(
          `Không thể chuyển trực tiếp từ "${existing.status}" sang "${nextStatus}".`,
          undefined,
          400,
        );
      }
    }

    const shouldRestock =
      Boolean(restock) &&
      !existing.restocked &&
      (nextStatus === "APPROVED" || nextStatus === "COMPLETED");

    const updated = await prisma.$transaction(async (tx) => {
      if (shouldRestock) {
        await tx.product.update({
          where: { id: existing.orderItem.product.id },
          data: { stock: { increment: existing.quantity } },
        });
      }

      const isTerminal = nextStatus === "COMPLETED" || nextStatus === "REJECTED";
      return tx.returnRequest.update({
        where: { id },
        data: {
          status: nextStatus,
          staffNote: staffNote !== undefined ? sanitizeText(staffNote) : existing.staffNote,
          restocked: existing.restocked || shouldRestock,
          resolvedById: user.id,
          resolvedAt: isTerminal ? new Date() : existing.resolvedAt,
        },
      });
    });

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: shouldRestock ? "RMA_UPDATED_AND_RESTOCKED" : "RMA_STATUS_UPDATED",
      targetResource: existing.rmaCode,
      request,
      status: nextStatus === "REJECTED" ? "WARNING" : "SUCCESS",
      details: `${existing.rmaCode} (${existing.order.orderCode}): ${existing.status} → ${nextStatus}${shouldRestock ? ` · Hoàn kho +${existing.quantity} (${existing.orderItem.product.sku})` : ""}`,
    });

    return apiSuccess({
      id: updated.id,
      rmaCode: updated.rmaCode,
      status: updated.status,
      restocked: updated.restocked,
    });
  } catch {
    return apiServerError("Không thể cập nhật trạng thái đổi/trả.");
  }
}
