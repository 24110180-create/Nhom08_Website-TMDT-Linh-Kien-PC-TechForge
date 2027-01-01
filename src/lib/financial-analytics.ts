
import type { CategoryCode } from "@/generated/prisma/client";

type FinancialItem = {
  quantity: number;
  unitPrice: number | string | { toString(): string };
  unitCost: number | string | { toString(): string };
  product: {
    category: {
      code: CategoryCode;
    };
  };
};

type FinancialOrder = {
  id: string;
  status: string;
  buildId: string | null;
  items: FinancialItem[];
};

export const FINANCIAL_CATEGORIES: CategoryCode[] = [
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
];

export function calculateMarginPct(
  revenue: number,
  profit: number,
): number {
  if (revenue <= 0) return 0;

  return Number(((profit / revenue) * 100).toFixed(2));
}

export function calculateGrowthPct(
  current: number,
  previous: number,
): number | null {
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }

  return Number(
    (((current - previous) / Math.abs(previous)) * 100).toFixed(2),
  );
}

export function calculateItemFinancials(item: FinancialItem) {
  const revenue = Number(item.unitPrice) * item.quantity;
  const cost = Number(item.unitCost) * item.quantity;

  return {
    revenue,
    cost,
    profit: revenue - cost,
    quantity: item.quantity,
  };
}

export function summarizeFinancialOrders(
  orders: FinancialOrder[],
  categoryFilter: CategoryCode | null = null,
) {
  let revenue = 0;
  let cost = 0;
  let validOrders = 0;
  let buildOrders = 0;
  let unitsSold = 0;

  for (const order of orders) {
    if (order.status === "CANCELLED") continue;

    const matchingItems = categoryFilter
      ? order.items.filter(
          (item) => item.product.category.code === categoryFilter,
        )
      : order.items;

    if (matchingItems.length === 0) continue;

    validOrders += 1;

    if (order.buildId) {
      buildOrders += 1;
    }

    for (const item of matchingItems) {
      const financials = calculateItemFinancials(item);

      revenue += financials.revenue;
      cost += financials.cost;
      unitsSold += financials.quantity;
    }
  }

  const profit = revenue - cost;

  return {
    revenue: Math.round(revenue),
    cost: Math.round(cost),
    profit: Math.round(profit),
    marginPct: calculateMarginPct(revenue, profit),
    validOrders,
    buildOrders,
    unitsSold,
    aov: validOrders > 0
      ? Math.round(revenue / validOrders)
      : 0,
  };
}

export function analyzeCategoryFinancials(
  orders: FinancialOrder[],
) {
  const stats = new Map<
    CategoryCode,
    {
      revenue: number;
      cost: number;
      unitsSold: number;
      orderIds: Set<string>;
    }
  >();

  for (const category of FINANCIAL_CATEGORIES) {
    stats.set(category, {
      revenue: 0,
      cost: 0,
      unitsSold: 0,
      orderIds: new Set<string>(),
    });
  }

  for (const order of orders) {
    if (order.status === "CANCELLED") continue;

    for (const item of order.items) {
      const category = item.product.category.code;
      const entry = stats.get(category);

      if (!entry) continue;

      const financials = calculateItemFinancials(item);

      entry.revenue += financials.revenue;
      entry.cost += financials.cost;
      entry.unitsSold += financials.quantity;
      entry.orderIds.add(order.id);
    }
  }

  const totalRevenue = Array.from(stats.values()).reduce(
    (sum, entry) => sum + entry.revenue,
    0,
  );

  return Array.from(stats.entries()).map(
    ([category, entry]) => {
      const profit = entry.revenue - entry.cost;
      const orderCount = entry.orderIds.size;

      return {
        category,
        revenue: Math.round(entry.revenue),
        cost: Math.round(entry.cost),
        profit: Math.round(profit),
        marginPct: calculateMarginPct(
          entry.revenue,
          profit,
        ),
        orderCount,
        unitsSold: entry.unitsSold,
        aov: orderCount > 0
          ? Math.round(entry.revenue / orderCount)
          : 0,
        revenueSharePct: totalRevenue > 0
          ? Number(
              ((entry.revenue / totalRevenue) * 100).toFixed(2),
            )
          : 0,
      };
    },
  );
}
