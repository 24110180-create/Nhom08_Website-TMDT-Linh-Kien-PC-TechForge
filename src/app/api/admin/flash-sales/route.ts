import type { NextRequest } from "next/server";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["ADMIN"], "/api/admin/flash-sales");
  if (response) return response;

  try {
    const sales = await prisma.flashSale.findMany({
      orderBy: { endAt: "desc" },
      include: {
        items: {
          include: { product: { select: { name: true, sku: true, price: true } } },
        },
      },
    });
    return apiSuccess({
      flashSales: sales.map((s) => ({
        ...s,
        startAt: s.startAt.toISOString(),
        endAt: s.endAt.toISOString(),
        items: s.items.map((it) => ({
          ...it,
          salePrice: Number(it.salePrice),
          originalPrice: Number(it.product.price),
          productName: it.product.name,
          productSku: it.product.sku,
        })),
      })),
    });
  } catch {
    return apiServerError("Không thể tải danh sách Flash Sale.");
  }
}
