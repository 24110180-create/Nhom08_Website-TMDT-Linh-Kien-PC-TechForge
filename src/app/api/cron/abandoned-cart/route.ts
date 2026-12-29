import type { NextRequest } from "next/server";
import { apiForbidden, apiServerError, apiSuccess } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { getSessionUser } from "@/lib/auth";
import { buildAbandonedCartHtml, sendAndLogEmail } from "@/lib/email";
import prisma from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET?.trim();
    const authHeader = request.headers.get("authorization");
    const isCronValid = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

    const user = await getSessionUser(request);
    const isAdmin = user?.role === "ADMIN";

    if (!isCronValid && !isAdmin) {
      return apiForbidden("Chỉ ADMIN hoặc Cron hợp lệ mới được kích hoạt quét giỏ hàng bỏ quên.");
    }

    const cutoff = new Date(Date.now() - 15 * 60_000);
    const abandonedCarts = await prisma.cart.findMany({
      where: {
        updatedAt: { lte: cutoff },
        abandonedEmailSentAt: null,
        items: { some: {} },
      },
      include: {
        user: { select: { id: true, email: true, fullName: true } },
        items: { select: { id: true, quantity: true } },
      },
      take: 25,
    });

    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin).replace(/\/+$/, "");
    const activeVoucher = await prisma.voucher.findFirst({
      where: { isActive: true, endAt: { gte: new Date() } },
      orderBy: { discountValue: "desc" },
      select: { code: true },
    });
    const voucherCode = activeVoucher?.code ?? "COMEBACK300";

    const sentLogs: Array<{ toEmail: string; status: string; itemCount: number }> = [];
    for (const cart of abandonedCarts) {
      const itemCount = cart.items.reduce((s, it) => s + it.quantity, 0);
      const result = await sendAndLogEmail({
        userId: cart.user.id,
        toEmail: cart.user.email,
        emailType: "ABANDONED_CART",
        subject: `[TechForge PC] Đừng bỏ quên ${itemCount} linh kiện trong giỏ — Tặng mã ${voucherCode}`,
        html: buildAbandonedCartHtml({
          fullName: cart.user.fullName,
          itemCount,
          voucherCode,
          appUrl,
        }),
      });
      await prisma.cart.update({
        where: { id: cart.id },
        data: { abandonedEmailSentAt: new Date() },
      });
      sentLogs.push({ toEmail: cart.user.email, status: result.status, itemCount });
    }

    await recordAuditLog({
      userId: user?.id ?? null,
      role: user?.role ?? "CRON",
      action: "ABANDONED_CART_SCAN",
      targetResource: "/api/cron/abandoned-cart",
      request,
      status: "SUCCESS",
      details: `Quét và gửi ${sentLogs.length} email nhắc giỏ hàng bỏ quên (mã ${voucherCode})`,
    });

    return apiSuccess({
      scannedCount: abandonedCarts.length,
      sentCount: sentLogs.length,
      voucherCode,
      sentLogs,
    });
  } catch {
    return apiServerError("Không thể chạy quét giỏ hàng bỏ quên.");
  }
}
