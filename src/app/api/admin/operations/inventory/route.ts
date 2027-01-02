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
import { sanitizeText } from "@/lib/security";

const restockSchema = z.object({
  id: z.string().min(1),
  delta: z.number().int().min(1).max(1000).optional(),
  newStock: z.number().int().min(0).max(10000).optional(),
  reason: z.string().trim().min(2, "Vui lòng nhập lý do nhập kho.").max(300),
});

export async function GET(request: NextRequest) {
  const { response } = await requireRole(
    request,
    ["STAFF", "ADMIN"],
    "/api/admin/operations/inventory",
  );
  if (response) return response;

  try {
    const threshold = Number(request.nextUrl.searchParams.get("threshold") ?? 10) || 10;
    const [
      totalProducts,
      outOfStock,
      lowStockItems,
      pendingOrders,
      confirmedOrders,
      issuedDocsCount,
      pendingReturns,
      recentPendingOrders,
    ] = await Promise.all([
      prisma.product.count({ where: { isActive: true } }),
      prisma.product.count({ where: { isActive: true, stock: 0 } }),
      prisma.product.findMany({
        where: { isActive: true, stock: { lte: threshold } },
        include: { category: { select: { code: true, name: true } } },
        orderBy: [{ stock: "asc" }, { name: "asc" }],
      }),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { status: "CONFIRMED" } }),
      prisma.digitalDocument.count(),
      prisma.returnRequest.count({ where: { status: "PENDING" } }),
      prisma.order.findMany({
        where: { status: "PENDING" },
        include: {
          user: { select: { fullName: true } },
          payments: { orderBy: { createdAt: "desc" }, take: 1 },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

    return apiSuccess({
      summary: {
        totalProducts,
        outOfStock,
        lowStockCount: lowStockItems.length,
        pendingOrders,
        confirmedOrders,
        issuedDocsCount,
        pendingReturns,
      },
      lowStockItems: lowStockItems.map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        brand: p.brand,
        imageUrl: p.imageUrl,
        stock: p.stock,
        price: Number(p.price),
        categoryCode: p.category.code,
      })),
      recentPendingOrders: recentPendingOrders.map((o) => ({
        id: o.id,
        orderCode: o.orderCode,
        customerName: o.user.fullName,
        totalAmount: Number(o.totalAmount),
        paymentMethod: o.payments[0]?.paymentMethod ?? null,
        paymentStatus: o.payments[0]?.paymentStatus ?? null,
        createdAt: o.createdAt.toISOString(),
      })),
    });
  } catch {
    return apiServerError("Không thể tải cảnh báo tồn kho.");
  }
}

export async function POST(request: NextRequest) {
  const { user, response } = await requireRole(
    request,
    ["STAFF", "ADMIN"],
    "/api/admin/operations/inventory",
  );
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = restockSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message ?? "Dữ liệu nhập kho không hợp lệ.",
        parsed.error.issues,
        400,
      );
    }

    if (parsed.data.delta === undefined && parsed.data.newStock === undefined) {
      return apiValidationError("Vui lòng nhập số lượng cộng thêm hoặc tồn kho mới.", undefined, 400);
    }

    const existing = await prisma.product.findUnique({ where: { id: parsed.data.id } });
    if (!existing) return apiNotFound("Không tìm thấy linh kiện.");

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.data.newStock !== undefined) {
        return tx.product.update({
          where: { id: existing.id },
          data: { stock: parsed.data.newStock },
        });
      }
      return tx.product.update({
        where: { id: existing.id },
        data: { stock: { increment: parsed.data.delta! } },
      });
    });

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: "PRODUCT_STOCK_RESTOCKED",
      targetResource: `/api/admin/operations/products/${existing.id}`,
      request,
      status: "SUCCESS",
      details: `Nhập kho ${existing.sku}: ${existing.stock} → ${updated.stock} · Lý do: ${sanitizeText(parsed.data.reason)}`,
    });

    return apiSuccess({
      id: updated.id,
      sku: updated.sku,
      previousStock: existing.stock,
      stock: updated.stock,
    });
  } catch {
    return apiServerError("Không thể cập nhật nhập kho nhanh.");
  }
}
