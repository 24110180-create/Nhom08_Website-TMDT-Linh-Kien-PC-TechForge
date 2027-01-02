import type { NextRequest } from "next/server";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["ADMIN"], "/api/admin/bi/timeseries-geo");
  if (response) return response;

  try {
    const sp = request.nextUrl.searchParams;
    const days = Number(sp.get("days") ?? 180);
    const startDate = Number.isFinite(days) && days > 0 && days < 9999 ? new Date(Date.now() - days * 86_400_000) : null;
    const utm = sp.get("utm")?.trim() || "";

    const orders = await prisma.order.findMany({
      where: {
        status: { not: "CANCELLED" },
        ...(startDate ? { createdAt: { gte: startDate } } : {}),
        ...(utm && utm !== "ALL" ? { utmSource: utm } : {}),
      },
      select: {
        createdAt: true,
        totalAmount: true,
        province: true,
        lat: true,
        lng: true,
      },
      orderBy: { createdAt: "asc" },
    });

    const monthlyMap = new Map<string, { period: string; revenue: number; orders: number }>();
    const provinceMap = new Map<
      string,
      { province: string; lat: number; lng: number; revenue: number; orders: number }
    >();

    for (const o of orders) {
      const d = o.createdAt;
      const key =
        days <= 45
          ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
          : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

      const ts = monthlyMap.get(key) ?? { period: key, revenue: 0, orders: 0 };
      ts.revenue += Number(o.totalAmount);
      ts.orders += 1;
      monthlyMap.set(key, ts);

      const pv = provinceMap.get(o.province) ?? {
        province: o.province,
        lat: o.lat,
        lng: o.lng,
        revenue: 0,
        orders: 0,
      };
      pv.revenue += Number(o.totalAmount);
      pv.orders += 1;
      provinceMap.set(o.province, pv);
    }

    return apiSuccess({
      timeseries: Array.from(monthlyMap.values()),
      geo: Array.from(provinceMap.values()).sort((a, b) => b.orders - a.orders),
    });
  } catch {
    return apiServerError("Không thể tải dữ liệu chuỗi thời gian & bản đồ địa lý.");
  }
}
