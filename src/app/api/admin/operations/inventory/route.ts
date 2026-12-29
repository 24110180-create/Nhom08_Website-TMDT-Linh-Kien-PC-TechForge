import type { NextRequest } from "next/server";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["STAFF", "ADMIN"], "/api/admin/operations/inventory");
  if (response) return response;

  try {
    const threshold = Number(request.nextUrl.searchParams.get("threshold") ?? 10) || 10;
    const [totalProducts, outOfStock, lowStockItems, pendingOrders, confirmedOrders] = await Promise.all([
      prisma.product.count({ where: { isActive: true } }),
      prisma.product.count({ where: { isActive: true, stock: 0 } }),
      prisma.product.findMany({
        where: { isActive: true, stock: { lte: threshold } },
        include: { category: { select: { code: true, name: true } } },
        orderBy: { stock: "asc" },
      }),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { status: "CONFIRMED" } }),
    ]);

    return apiSuccess({
      summary: {
        totalProducts,
        outOfStock,
        lowStockCount: lowStockItems.length,
        pendingOrders,
        confirmedOrders,
      },
      lowStockItems: lowStockItems.map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        brand: p.brand,
        stock: p.stock,
        price: Number(p.price),
        categoryCode: p.category.code,
      })),
    });
  } catch {
    return apiServerError("Không thể tải cảnh báo tồn kho.");
  }
}
