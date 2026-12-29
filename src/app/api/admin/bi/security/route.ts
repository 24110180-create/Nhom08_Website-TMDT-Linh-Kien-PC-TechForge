import type { NextRequest } from "next/server";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["ADMIN"], "/api/admin/bi/security");
  if (response) return response;

  try {
    const [
      failedPayments,
      totalPayments,
      vnpayChecksumErrors,
      failedLoginUsers,
      cancelledOrders,
      recentPageViews,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.payment.count({ where: { paymentStatus: "FAILED" } }),
      prisma.payment.count(),
      prisma.auditLog.count({ where: { action: "VNPAY_INVALID_CHECKSUM" } }),
      prisma.user.findMany({
        where: { failedLoginAttempts: { gte: 5 } },
        select: { id: true, email: true, fullName: true, failedLoginAttempts: true, lockedUntil: true },
      }),
      prisma.order.groupBy({
        by: ["utmSource"],
        where: { status: "CANCELLED" },
        _count: { id: true },
      }),
      prisma.eventLog.findMany({
        where: { eventType: "page_view" },
        select: { ipAddress: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 1200,
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
        include: { user: { select: { email: true } } },
      }),
    ]);

    // Phát hiện IP click ảo: > 20 page_view trong bất kỳ cửa sổ 60 giây nào
    const viewsByIp = new Map<string, number[]>();
    for (const v of recentPageViews) {
      const list = viewsByIp.get(v.ipAddress) ?? [];
      list.push(v.createdAt.getTime());
      viewsByIp.set(v.ipAddress, list);
    }

    const suspiciousIps: Array<{ ipAddress: string; maxPerMinute: number }> = [];
    for (const [ip, timestamps] of viewsByIp.entries()) {
      timestamps.sort((a, b) => a - b);
      let left = 0;
      let maxInWin = 0;
      for (let right = 0; right < timestamps.length; right++) {
        while (timestamps[right] - timestamps[left] > 60_000) left++;
        maxInWin = Math.max(maxInWin, right - left + 1);
      }
      if (maxInWin > 20) {
        suspiciousIps.push({ ipAddress: ip, maxPerMinute: maxInWin });
      }
    }

    const paymentFailRatePct =
      totalPayments > 0 ? Math.round((failedPayments / totalPayments) * 1000) / 10 : 0;

    return apiSuccess({
      metrics: {
        failedPayments,
        totalPayments,
        paymentFailRatePct,
        vnpayChecksumErrors,
        failedLoginAccountsCount: failedLoginUsers.length,
        cancelledSpikes: cancelledOrders.map((c) => ({
          utmSource: c.utmSource || "direct",
          count: c._count.id,
        })),
        suspiciousClickFraudIps: suspiciousIps.sort((a, b) => b.maxPerMinute - a.maxPerMinute),
      },
      lockedAccounts: failedLoginUsers.map((u) => ({
        ...u,
        lockedUntil: u.lockedUntil?.toISOString() ?? null,
      })),
      auditLogs: recentAuditLogs.map((l) => ({
        id: l.id,
        action: l.action,
        role: l.role,
        email: l.user?.email ?? null,
        targetResource: l.targetResource,
        ipAddress: l.ipAddress,
        status: l.status,
        details: l.details,
        createdAt: l.createdAt.toISOString(),
      })),
    });
  } catch {
    return apiServerError("Không thể tải dữ liệu giám sát an toàn vận hành.");
  }
}
