import type { NextRequest } from "next/server";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

const STEPS = [
  "page_view",
  "product_view",
  "build_pc_start",
  "add_to_cart",
  "begin_checkout",
  "purchase",
] as const;

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["ADMIN"], "/api/admin/bi/funnel");
  if (response) return response;

  try {
    const sp = request.nextUrl.searchParams;
    const days = Number(sp.get("days") ?? 180);
    const startDate = Number.isFinite(days) && days > 0 && days < 9999 ? new Date(Date.now() - days * 86_400_000) : null;
    const utm = sp.get("utm")?.trim() || "";

    const events = await prisma.eventLog.findMany({
      where: {
        ...(startDate ? { createdAt: { gte: startDate } } : {}),
        ...(utm && utm !== "ALL" ? { utmSource: utm } : {}),
      },
      select: { eventType: true, utmSource: true, deviceType: true },
    });

    const stepCounts = new Map<string, number>();
    const utmBreakdown = new Map<string, { utmSource: string; views: number; builds: number; purchases: number }>();
    const deviceCounts = new Map<string, number>();

    for (const ev of events) {
      stepCounts.set(ev.eventType, (stepCounts.get(ev.eventType) ?? 0) + 1);
      deviceCounts.set(ev.deviceType, (deviceCounts.get(ev.deviceType) ?? 0) + 1);

      const src = ev.utmSource || "direct";
      const cur = utmBreakdown.get(src) ?? { utmSource: src, views: 0, builds: 0, purchases: 0 };
      if (ev.eventType === "page_view") cur.views += 1;
      if (ev.eventType === "build_pc_start") cur.builds += 1;
      if (ev.eventType === "purchase") cur.purchases += 1;
      utmBreakdown.set(src, cur);
    }

    const funnel = STEPS.map((step) => ({
      step,
      count: stepCounts.get(step) ?? 0,
    }));

    const utmPerformance = Array.from(utmBreakdown.values())
      .map((u) => ({
        ...u,
        conversionPct: u.views > 0 ? Math.round((u.purchases / u.views) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.purchases - a.purchases);

    return apiSuccess({
      funnel,
      utmPerformance,
      devices: Array.from(deviceCounts.entries()).map(([name, value]) => ({ name, value })),
    });
  } catch {
    return apiServerError("Không thể tải dữ liệu phễu chuyển đổi & UTM.");
  }
}
