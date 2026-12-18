import type { CategoryCode } from "@/generated/prisma/client";
import {
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { requireRoleWithAudit } from "@/lib/auth";
import prisma from "@/lib/prisma";

const RANGE_DAYS: Record<string, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "180d": 180,
};

const VALID_CATEGORIES = new Set<string>([
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
]);

export async function GET(request: Request) {
  try {
    const auth = await requireRoleWithAudit(request, ["ADMIN"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { searchParams } = new URL(request.url);
    const category = (searchParams.get("category") || "").toUpperCase();
    const rangeParam = searchParams.get("range") || "180d";
    const utmParam = searchParams.get("utmSource") || "ALL";

    if (!VALID_CATEGORIES.has(category)) {
      return apiValidationError("Danh mục drill-down không hợp lệ.");
    }

    const days = RANGE_DAYS[rangeParam] ?? 180;
    const start = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const products = await prisma.product.findMany({
      where: { category: { code: category as CategoryCode } },
      include: {
        orderItems: {
          where: {
            order: {
              createdAt: { gte: start },
              status: { not: "CANCELLED" },
              ...(utmParam !== "ALL" ? { utmSource: utmParam } : {}),
            },
          },
          select: {
            orderId: true,
            quantity: true,
            unitPrice: true,
            unitCost: true,
          },
        },
      },
    });

    const skus = products
      .map((p) => {
        let unitsSold = 0;
        let revenue = 0;
        let cost = 0;
        const orderSet = new Set<string>();

        for (const item of p.orderItems) {
          unitsSold += item.quantity;
          revenue += Number(item.unitPrice) * item.quantity;
          cost += Number(item.unitCost) * item.quantity;
          orderSet.add(item.orderId);
        }

        const profit = revenue - cost;
        const marginPct =
          revenue > 0
            ? (profit / revenue) * 100
            : Number(p.salePrice) > 0
              ? ((Number(p.salePrice) - Number(p.costPrice)) /
                  Number(p.salePrice)) *
                100
              : 0;

        return {
          id: p.id,
          sku: p.sku,
          name: p.name,
          slug: p.slug,
          brand: p.brand,
          stockQty: p.stockQty,
          salePrice: Number(p.salePrice),
          costPrice: Number(p.costPrice),
          unitsSold,
          orderCount: orderSet.size,
          revenue: Math.round(revenue),
          cost: Math.round(cost),
          profit: Math.round(profit),
          marginPct: Number(marginPct.toFixed(1)),
        };
      })
      .sort((a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold);

    return apiSuccess({
      category,
      range: rangeParam,
      utmSource: utmParam,
      skus,
    });
  } catch (error) {
    console.error("[GET /api/analytics/drilldown]", error);
    return apiServerError();
  }
}
