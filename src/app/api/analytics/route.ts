import type { CategoryCode, Prisma, SecuritySeverity } from "@/generated/prisma/client";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { requireRoleWithAudit } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { analyzeMarketBasket } from "@/lib/market-basket";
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

const VALID_SEVERITIES = new Set<string>([
  "INFO",
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
]);

const FUNNEL_STEPS = [
  { key: "build_pc_start", label: "Bắt đầu Build PC" },
  { key: "build_pc_complete", label: "Hoàn tất cấu hình" },
  { key: "add_to_cart", label: "Thêm vào giỏ hàng" },
  { key: "begin_checkout", label: "Bắt đầu thanh toán" },
  { key: "purchase", label: "Mua hàng thành công" },
] as const;

const UTM_SOURCES = [
  "seo_organic",
  "user_share",
  "direct",
  "social_ads",
  "email_remarketing",
] as const;

function calcDeltaPct(current: number, previous: number): number | null {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export async function GET(request: Request) {
  try {
    const auth = await requireRoleWithAudit(request, ["ADMIN"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { searchParams } = new URL(request.url);
    const rangeParam = searchParams.get("range") || "180d";
    const days = RANGE_DAYS[rangeParam] ?? 180;
    const categoryParam = (searchParams.get("category") || "ALL").toUpperCase();
    const utmParam = searchParams.get("utmSource") || "ALL";
    const severityParam = (searchParams.get("severity") || "ALL").toUpperCase();

    const categoryFilter = VALID_CATEGORIES.has(categoryParam)
      ? (categoryParam as CategoryCode)
      : null;
    const utmFilter = utmParam !== "ALL" ? utmParam : null;
    const severityFilter = VALID_SEVERITIES.has(severityParam)
      ? (severityParam as SecuritySeverity)
      : null;

    const now = new Date();
    const currentStart = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    const prevStart = new Date(currentStart.getTime() - days * 24 * 60 * 60 * 1000);

    // Query current & previous window orders (non-cancelled for revenue/profit)
    const orderWhereBase: Prisma.OrderWhereInput = {
      createdAt: { gte: prevStart, lte: now },
      ...(utmFilter ? { utmSource: utmFilter } : {}),
    };

    const [allOrdersWindow, eventLogsCurrent, eventLogsPrev, securityLogsAll, paymentsCurrent] =
      await Promise.all([
        prisma.order.findMany({
          where: orderWhereBase,
          include: {
            items: {
              include: {
                product: { include: { category: true } },
              },
            },
          },
          orderBy: { createdAt: "asc" },
        }),
        prisma.eventLog.findMany({
          where: {
            createdAt: { gte: currentStart, lte: now },
            ...(utmFilter ? { utmSource: utmFilter } : {}),
          },
          select: { eventName: true, deviceType: true, utmSource: true },
        }),
        prisma.eventLog.findMany({
          where: {
            createdAt: { gte: prevStart, lt: currentStart },
            ...(utmFilter ? { utmSource: utmFilter } : {}),
          },
          select: { eventName: true },
        }),
        prisma.securityLog.findMany({
          where: {
            createdAt: { gte: prevStart, lte: now },
          },
          include: {
            user: { select: { email: true, role: true } },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.payment.findMany({
          where: {
            createdAt: { gte: currentStart, lte: now },
          },
          select: {
            status: true,
            checksumValid: true,
          },
        }),
      ]);

    const currentOrders = allOrdersWindow.filter((o) => o.createdAt >= currentStart);
    const prevOrders = allOrdersWindow.filter((o) => o.createdAt < currentStart);

    // Helper to sum revenue/cost/orders respecting category filter
    const summarizeOrders = (orders: typeof allOrdersWindow, catFilter: CategoryCode | null) => {
      let revenue = 0;
      let cost = 0;
      let validOrders = 0;
      let buildOrders = 0;

      for (const order of orders) {
        if (order.status === "CANCELLED") continue;
        const matchingItems = catFilter
          ? order.items.filter((it) => it.product.category.code === catFilter)
          : order.items;
        if (matchingItems.length === 0) continue;

        validOrders += 1;
        if (order.buildId) buildOrders += 1;

        for (const item of matchingItems) {
          revenue += Number(item.unitPrice) * item.quantity;
          cost += Number(item.unitCost) * item.quantity;
        }
      }

      const profit = revenue - cost;
      const marginPct = revenue > 0 ? (profit / revenue) * 100 : 0;
      const aov = validOrders > 0 ? revenue / validOrders : 0;

      return { revenue, cost, profit, marginPct, validOrders, buildOrders, aov };
    };

    const currentSummary = summarizeOrders(currentOrders, categoryFilter);
    const prevSummary = summarizeOrders(prevOrders, categoryFilter);

    // Funnel metrics (current & previous)
    const countEvent = (rows: Array<{ eventName: string }>, name: string) =>
      rows.filter((r) => r.eventName === name).length;

    const funnel = FUNNEL_STEPS.map((step, idx) => {
      const count = countEvent(eventLogsCurrent, step.key);
      const firstCount = countEvent(eventLogsCurrent, FUNNEL_STEPS[0].key);
      const prevStepCount =
        idx === 0 ? count : countEvent(eventLogsCurrent, FUNNEL_STEPS[idx - 1].key);
      return {
        step: step.key,
        label: step.label,
        count,
        overallConversionPct:
          firstCount > 0 ? Number(((count / firstCount) * 100).toFixed(1)) : 0,
        stepConversionPct:
          prevStepCount > 0 ? Number(((count / prevStepCount) * 100).toFixed(1)) : 0,
      };
    });

    const curBuildStart = countEvent(eventLogsCurrent, "build_pc_start");
    const curPurchase = countEvent(eventLogsCurrent, "purchase");
    const prevBuildStart = countEvent(eventLogsPrev, "build_pc_start");
    const prevPurchase = countEvent(eventLogsPrev, "purchase");

    const buildConversionPct =
      curBuildStart > 0 ? Number(((curPurchase / curBuildStart) * 100).toFixed(1)) : 0;
    const prevBuildConversionPct =
      prevBuildStart > 0 ? Number(((prevPurchase / prevBuildStart) * 100).toFixed(1)) : 0;

    // Security metrics
    const currentSecLogs = securityLogsAll.filter((s) => s.createdAt >= currentStart);
    const prevSecLogs = securityLogsAll.filter((s) => s.createdAt < currentStart);
    const securityAlertCount = currentSecLogs.filter(
      (s) => s.severity === "HIGH" || s.severity === "CRITICAL" || s.severity === "MEDIUM",
    ).length;
    const prevSecurityAlertCount = prevSecLogs.filter(
      (s) => s.severity === "HIGH" || s.severity === "CRITICAL" || s.severity === "MEDIUM",
    ).length;

    // 1. Category Bar+Line data (computed across all 8 categories for current window + UTM filter)
    const categoryStatsMap = new Map<
      CategoryCode,
      {
        revenue: number;
        cost: number;
        unitsSold: number;
        orderIds: Set<string>;
      }
    >();
    for (const code of VALID_CATEGORIES) {
      categoryStatsMap.set(code as CategoryCode, {
        revenue: 0,
        cost: 0,
        unitsSold: 0,
        orderIds: new Set<string>(),
      });
    }

    for (const order of currentOrders) {
      if (order.status === "CANCELLED") continue;
      for (const item of order.items) {
        const code = item.product.category.code;
        const entry = categoryStatsMap.get(code);
        if (!entry) continue;
        entry.revenue += Number(item.unitPrice) * item.quantity;
        entry.cost += Number(item.unitCost) * item.quantity;
        entry.unitsSold += item.quantity;
        entry.orderIds.add(order.id);
      }
    }

    const categoryPerformance = Array.from(categoryStatsMap.entries()).map(
      ([category, stat]) => {
        const profit = stat.revenue - stat.cost;
        const marginPct = stat.revenue > 0 ? (profit / stat.revenue) * 100 : 0;
        const orderCount = stat.orderIds.size;
        const aov = orderCount > 0 ? stat.revenue / orderCount : 0;
        return {
          category,
          revenue: Math.round(stat.revenue),
          cost: Math.round(stat.cost),
          profit: Math.round(profit),
          marginPct: Number(marginPct.toFixed(1)),
          orderCount,
          unitsSold: stat.unitsSold,
          aov: Math.round(aov),
        };
      },
    );

    // 2. Market Basket Analysis
    const marketBasket = analyzeMarketBasket(currentOrders, {
      categoryFilter,
      maxNodes: 20,
      maxEdges: 32,
      maxPairs: 50,
      minPairCount: 1,
    });

    // 3. Time-series Revenue by UTM Source (always show all UTMs for cross-filter unless UTM is filtered)
    const useDailyBuckets = days <= 30;
    const allOrdersForTimeSeries = await prisma.order.findMany({
      where: {
        createdAt: { gte: currentStart, lte: now },
        status: { not: "CANCELLED" },
      },
      include: {
        items: { include: { product: { include: { category: true } } } },
      },
      orderBy: { createdAt: "asc" },
    });

    const bucketMap = new Map<
      string,
      Record<
        string,
        { revenue: number; profit: number; orders: number }
      >
    >();

    for (const order of allOrdersForTimeSeries) {
      const matchingItems = categoryFilter
        ? order.items.filter((it) => it.product.category.code === categoryFilter)
        : order.items;
      if (matchingItems.length === 0) continue;

      const bucketKey = useDailyBuckets
        ? order.createdAt.toISOString().slice(0, 10)
        : order.createdAt.toISOString().slice(0, 7);

      const utm = order.utmSource || "direct";
      const bucket = bucketMap.get(bucketKey) ?? {};
      const cell = bucket[utm] ?? { revenue: 0, profit: 0, orders: 0 };

      let ordRev = 0;
      let ordCost = 0;
      for (const it of matchingItems) {
        ordRev += Number(it.unitPrice) * it.quantity;
        ordCost += Number(it.unitCost) * it.quantity;
      }
      cell.revenue += ordRev;
      cell.profit += ordRev - ordCost;
      cell.orders += 1;
      bucket[utm] = cell;
      bucketMap.set(bucketKey, bucket);
    }

    const timeBuckets = Array.from(bucketMap.keys()).sort();
    const utmSeriesList = Array.from(
      new Set([
        ...UTM_SOURCES,
        ...allOrdersForTimeSeries
          .map((o) => o.utmSource)
          .filter((u): u is string => Boolean(u)),
      ]),
    );

    const timeSeries = {
      granularity: useDailyBuckets ? "day" : "month",
      buckets: timeBuckets,
      series: utmSeriesList.map((utm) => ({
        utmSource: utm,
        points: timeBuckets.map((b) => {
          const cell = bucketMap.get(b)?.[utm] ?? {
            revenue: 0,
            profit: 0,
            orders: 0,
          };
          return {
            revenue: Math.round(cell.revenue),
            profit: Math.round(cell.profit),
            orders: cell.orders,
            aov: cell.orders > 0 ? Math.round(cell.revenue / cell.orders) : 0,
          };
        }),
      })),
    };

    // 4. Security distribution + Payment Integrity + Logs table
    const secDistMap = new Map<
      string,
      { eventType: string; count: number; criticalCount: number; highCount: number }
    >();
    for (const s of currentSecLogs) {
      const cur = secDistMap.get(s.eventType) ?? {
        eventType: s.eventType,
        count: 0,
        criticalCount: 0,
        highCount: 0,
      };
      cur.count += 1;
      if (s.severity === "CRITICAL") cur.criticalCount += 1;
      if (s.severity === "HIGH") cur.highCount += 1;
      secDistMap.set(s.eventType, cur);
    }

    const totalPayments = paymentsCurrent.length;
    const failedPayments = paymentsCurrent.filter((p) => p.status === "FAILED").length;
    const invalidChecksumEvents = currentSecLogs.filter(
      (s) => s.eventType === "INVALID_PAYMENT_CHECKSUM",
    ).length;

    const filteredSecurityLogs = currentSecLogs
      .filter((s) => (!severityFilter ? true : s.severity === severityFilter))
      .slice(0, 50)
      .map((s) => ({
        id: s.id,
        eventType: s.eventType,
        severity: s.severity,
        ipAddress: s.ipAddress,
        userAgent: s.userAgent,
        userEmail: s.user?.email ?? null,
        details: s.details,
        createdAt: s.createdAt,
      }));

    return apiSuccess({
      filters: {
        range: rangeParam,
        category: categoryFilter ?? "ALL",
        utmSource: utmFilter ?? "ALL",
        severity: severityFilter ?? "ALL",
      },
      kpis: {
        totalRevenue: Math.round(currentSummary.revenue),
        revenueDeltaPct: calcDeltaPct(currentSummary.revenue, prevSummary.revenue),
        netProfit: Math.round(currentSummary.profit),
        profitMarginPct: Number(currentSummary.marginPct.toFixed(1)),
        profitDeltaPct: calcDeltaPct(currentSummary.profit, prevSummary.profit),
        orderCount: currentSummary.validOrders,
        aov: Math.round(currentSummary.aov),
        buildConversionPct,
        conversionDeltaPct: Number(
          (buildConversionPct - prevBuildConversionPct).toFixed(1),
        ),
        buildOrderSharePct:
          currentSummary.validOrders > 0
            ? Number(
                (
                  (currentSummary.buildOrders / currentSummary.validOrders) *
                  100
                ).toFixed(1),
              )
            : 0,
        securityAlertCount,
        securityDeltaPct: calcDeltaPct(securityAlertCount, prevSecurityAlertCount),
      },
      categoryPerformance,
       marketBasket,
      funnel,
      timeSeries,
      security: {
        distribution: Array.from(secDistMap.values()).sort(
          (a, b) => b.count - a.count,
        ),
        paymentIntegrity: {
          totalPayments,
          failedPayments,
          paymentErrorRatePct:
            totalPayments > 0
              ? Number(((failedPayments / totalPayments) * 100).toFixed(1))
              : 0,
          invalidChecksumEvents,
          checksumErrorRatePct:
            totalPayments > 0
              ? Number(((invalidChecksumEvents / totalPayments) * 100).toFixed(1))
              : 0,
        },
        logs: filteredSecurityLogs,
      },
    });
  } catch (error) {
    console.error("[GET /api/analytics]", error);
    return apiServerError();
  }
}
