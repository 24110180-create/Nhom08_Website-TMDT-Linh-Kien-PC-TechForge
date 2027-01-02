import type { NextRequest } from "next/server";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

function getStartDate(daysParam: string | null): Date | null {
  const days = daysParam ? Number(daysParam) : 180;
  if (!Number.isFinite(days) || days <= 0 || days >= 9999) return null;
  return new Date(Date.now() - days * 86_400_000);
}

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["ADMIN"], "/api/admin/bi/overview");
  if (response) return response;

  try {
    const sp = request.nextUrl.searchParams;
    const startDate = getStartDate(sp.get("days"));
    const utm = sp.get("utm")?.trim() || "";
    const category = sp.get("category")?.trim().toUpperCase() || "";

    const orderWhere = {
      ...(startDate ? { createdAt: { gte: startDate } } : {}),
      ...(utm && utm !== "ALL" ? { utmSource: utm } : {}),
    };

    const [orders, events, lockedUsers, securityAlerts, returns] = await Promise.all([
      prisma.order.findMany({
        where: orderWhere,
        include: {
          items: {
            include: {
              product: { include: { category: { select: { code: true } } } },
            },
          },
        },
      }),
      prisma.eventLog.groupBy({
        by: ["eventType"],
        where: {
          ...(startDate ? { createdAt: { gte: startDate } } : {}),
          ...(utm && utm !== "ALL" ? { utmSource: utm } : {}),
        },
        _count: { eventType: true },
      }),
      prisma.user.count({ where: { failedLoginAttempts: { gte: 5 } } }),
      prisma.auditLog.count({
        where: {
          status: { in: ["FAILURE", "WARNING"] },
          ...(startDate ? { createdAt: { gte: startDate } } : {}),
        },
      }),
      prisma.returnRequest.findMany({
        where: {
          ...(startDate ? { createdAt: { gte: startDate } } : {}),
        },
        select: { status: true, refundAmount: true },
      }),
    ]);

    let totalRevenue = 0;
    let totalCost = 0;
    let validOrders = 0;
    let cancelledOrders = 0;

    for (const o of orders) {
      if (o.status === "CANCELLED") {
        cancelledOrders++;
        continue;
      }
      const matchingItems =
        category && category !== "ALL"
          ? o.items.filter((it) => it.product.category.code === category)
          : o.items;
      if (category && category !== "ALL" && matchingItems.length === 0) continue;

      validOrders++;
      for (const it of matchingItems) {
        totalRevenue += Number(it.unitPrice) * it.quantity;
        totalCost += Number(it.costPriceSnapshot) * it.quantity;
      }
    }

    const netProfit = totalRevenue - totalCost;
    const netMarginPct = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 1000) / 10 : 0;

    const eventMap = new Map(events.map((e) => [e.eventType, e._count.eventType]));
    const buildStarts = eventMap.get("build_pc_start") ?? 0;
    const purchases = eventMap.get("purchase") ?? 0;
    const buildConversionPct =
      buildStarts > 0 ? Math.round((purchases / buildStarts) * 1000) / 10 : 0;

    let pendingReturns = 0;
    let completedReturns = 0;
    let totalRefunded = 0;
    for (const r of returns) {
      if (r.status === "PENDING") pendingReturns++;
      if (r.status === "COMPLETED") {
        completedReturns++;
        totalRefunded += Number(r.refundAmount);
      } else if (r.status === "APPROVED") {
        totalRefunded += Number(r.refundAmount);
      }
    }
    const returnRatePct =
      validOrders > 0
        ? Math.round((completedReturns / validOrders) * 1000) / 10
        : 0;

    return apiSuccess({
      kpis: {
        totalRevenue,
        netProfit,
        netMarginPct,
        validOrders,
        cancelledOrders,
        buildConversionPct,
        buildStarts,
        purchases,
        securityAlertCount: securityAlerts + lockedUsers,
        lockedUsers,
        pendingReturns,
        completedReturns,
        totalRefunded,
        returnRatePct,
      },
    });
  } catch {
    return apiServerError("Không thể tải KPI tổng quan BI.");
  }
}
