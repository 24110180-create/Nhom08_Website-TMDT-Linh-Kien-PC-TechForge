import type { NextRequest } from "next/server";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["ADMIN"], "/api/admin/bi/profit");
  if (response) return response;

  try {
    const sp = request.nextUrl.searchParams;
    const days = Number(sp.get("days") ?? 180);
    const startDate = Number.isFinite(days) && days > 0 && days < 9999 ? new Date(Date.now() - days * 86_400_000) : null;
    const utm = sp.get("utm")?.trim() || "";

    const items = await prisma.orderItem.findMany({
      where: {
        order: {
          status: { not: "CANCELLED" },
          ...(startDate ? { createdAt: { gte: startDate } } : {}),
          ...(utm && utm !== "ALL" ? { utmSource: utm } : {}),
        },
      },
      include: {
        product: {
          select: {
            category: { select: { code: true, name: true } },
          },
        },
      },
    });

    const buckets = new Map<
      string,
      { categoryCode: string; categoryName: string; revenue: number; cost: number; units: number }
    >();

    for (const it of items) {
      const code = it.product.category.code;
      const cur = buckets.get(code) ?? {
        categoryCode: code,
        categoryName: it.product.category.name,
        revenue: 0,
        cost: 0,
        units: 0,
      };
      cur.revenue += Number(it.unitPrice) * it.quantity;
      cur.cost += Number(it.costPriceSnapshot) * it.quantity;
      cur.units += it.quantity;
      buckets.set(code, cur);
    }

    const categories = Array.from(buckets.values())
      .map((b) => {
        const profit = b.revenue - b.cost;
        const marginPct = b.revenue > 0 ? Math.round((profit / b.revenue) * 1000) / 10 : 0;
        return { ...b, profit, marginPct };
      })
      .sort((a, b) => b.profit - a.profit);

    return apiSuccess({ categories });
  } catch {
    return apiServerError("Không thể tính toán biên lợi nhuận theo danh mục.");
  }
}
