import type { CategoryCode } from "@/generated/prisma/client";
import {
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { requireRoleWithAudit } from "@/lib/auth";
import prisma from "@/lib/prisma";
import {
  FINANCIAL_CATEGORIES,
  calculateMarginPct,
  calculateItemFinancials,
} from "@/lib/financial-analytics";

const RANGE_DAYS: Record<string, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "180d": 180,
};

const VALID_CATEGORIES = new Set<string>(
  FINANCIAL_CATEGORIES,
);

export async function GET(request: Request) {
  try {
    const auth = await requireRoleWithAudit(request, ["ADMIN"]);

    if (auth.errorResponse) return auth.errorResponse;

    const { searchParams } = new URL(request.url);

    const category = (
      searchParams.get("category") || ""
    ).toUpperCase();

    const rangeParam = searchParams.get("range") || "180d";
    const utmParam = searchParams.get("utmSource") || "ALL";

    if (!VALID_CATEGORIES.has(category)) {
      return apiValidationError(
        "Danh mục drill-down không hợp lệ.",
      );
    }

    const days = RANGE_DAYS[rangeParam] ?? 180;

    const now = new Date();

    const start = new Date(
      now.getTime() - days * 24 * 60 * 60 * 1000,
    );

    const products = await prisma.product.findMany({
      where: {
        category: {
          code: category as CategoryCode,
        },
      },

      include: {
        orderItems: {
          where: {
            order: {
              createdAt: {
                gte: start,
                lte: now,
              },

              status: {
                not: "CANCELLED",
              },

              ...(utmParam !== "ALL"
                ? { utmSource: utmParam }
                : {}),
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
          const financials = calculateItemFinancials({
            ...item,
            product: {
              category: {
                code: category as CategoryCode,
              },
            },
          });

          unitsSold += financials.quantity;
          revenue += financials.revenue;
          cost += financials.cost;

          orderSet.add(item.orderId);
        }

        const profit = revenue - cost;

        const salePrice = Number(p.salePrice);
        const costPrice = Number(p.costPrice);

        const marginPct = calculateMarginPct(
          revenue,
          profit,
        );

        const estimatedMarginPct = calculateMarginPct(
          salePrice,
          salePrice - costPrice,
        );

        return {
          id: p.id,
          sku: p.sku,
          name: p.name,
          slug: p.slug,
          brand: p.brand,
          stockQty: p.stockQty,

          salePrice,
          costPrice,

          unitsSold,
          orderCount: orderSet.size,

          revenue: Math.round(revenue),
          cost: Math.round(cost),
          profit: Math.round(profit),

          marginPct,
          estimatedMarginPct,

          hasSales: orderSet.size > 0,
          hasRevenue: revenue > 0,
        };
      })
      .sort(
        (a, b) =>
          b.revenue - a.revenue ||
          b.unitsSold - a.unitsSold ||
          a.sku.localeCompare(b.sku),
      );

    return apiSuccess({
      category,
      range: rangeParam,
      utmSource: utmParam,
      skus,
    });

  } catch (error) {
    console.error(
      "[GET /api/analytics/drilldown]",
      error,
    );

    return apiServerError();
  }
}
