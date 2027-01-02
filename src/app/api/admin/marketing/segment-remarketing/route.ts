import type { NextRequest } from "next/server";
import { render } from "@react-email/components";
import { z } from "zod";
import { RemarketingEmail } from "@/components/emails/RemarketingEmail";
import type { BuildSegment } from "@/generated/prisma/client";
import { apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { requireRole } from "@/lib/auth";
import { sendAndLogEmail } from "@/lib/email";
import prisma from "@/lib/prisma";

const SEGMENTS: BuildSegment[] = ["OFFICE", "GAMING", "WORKSTATION"];

const SEGMENT_META: Record<BuildSegment, { label: string; headline: string }> = {
  OFFICE: {
    label: "Văn phòng / Học tập",
    headline: "Gọn nhẹ, tiết kiệm & bền bỉ",
  },
  GAMING: {
    label: "Gaming",
    headline: "Chiến mượt AAA & eSports 144Hz",
  },
  WORKSTATION: {
    label: "Workstation / Đồ họa",
    headline: "Render 3D, AI & dựng phim 4K",
  },
};

const postSchema = z.object({
  segment: z.enum(["ALL", "OFFICE", "GAMING", "WORKSTATION"]),
  voucherCode: z.string().trim().min(2).max(40).optional(),
});

async function resolveDefaultVoucher(): Promise<string> {
  const active = await prisma.voucher.findFirst({
    where: { isActive: true, endAt: { gte: new Date() } },
    orderBy: { discountValue: "desc" },
    select: { code: true },
  });
  return active?.code ?? "COMEBACK300";
}

export async function GET(request: NextRequest) {
  const { response } = await requireRole(
    request,
    ["ADMIN"],
    "/api/admin/marketing/segment-remarketing",
  );
  if (response) return response;

  try {
    const [builds, defaultVoucherCode] = await Promise.all([
      prisma.pcBuild.findMany({
        where: { userId: { not: null } },
        orderBy: { updatedAt: "desc" },
        include: {
          user: { select: { id: true, email: true, fullName: true } },
        },
      }),
      resolveDefaultVoucher(),
    ]);

    const grouped = SEGMENTS.map((segment) => {
      const segmentBuilds = builds.filter((b) => b.segment === segment && b.user);
      const uniqueUsers = new Map<string, { id: string; email: string; fullName: string }>();
      for (const b of segmentBuilds) {
        if (b.user && !uniqueUsers.has(b.user.id)) {
          uniqueUsers.set(b.user.id, b.user);
        }
      }
      return {
        segment,
        label: SEGMENT_META[segment].label,
        headline: SEGMENT_META[segment].headline,
        buildCount: segmentBuilds.length,
        userCount: uniqueUsers.size,
        sampleBuilds: segmentBuilds.slice(0, 2).map((b) => b.name),
      };
    });

    return apiSuccess({
      segments: grouped,
      defaultVoucherCode,
    });
  } catch {
    return apiServerError("Không thể thống kê nhóm cấu hình remarketing.");
  }
}

export async function POST(request: NextRequest) {
  const { user, response } = await requireRole(
    request,
    ["ADMIN"],
    "/api/admin/marketing/segment-remarketing",
  );
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        "Tham số remarketing không hợp lệ.",
        parsed.error.issues,
        400,
      );
    }

    const targetSegments: BuildSegment[] =
      parsed.data.segment === "ALL" ? SEGMENTS : [parsed.data.segment];

    const voucherCode =
      parsed.data.voucherCode?.toUpperCase() || (await resolveDefaultVoucher());
    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
    ).replace(/\/+$/, "");

    const builds = await prisma.pcBuild.findMany({
      where: {
        userId: { not: null },
        segment: { in: targetSegments },
      },
      orderBy: { updatedAt: "desc" },
      include: {
        user: { select: { id: true, email: true, fullName: true } },
      },
    });

    // Deduplicate per (userId, segment) so each customer gets at most 1 tailored email per segment
    const recipientMap = new Map<
      string,
      { userId: string; email: string; fullName: string; segment: BuildSegment }
    >();
    for (const b of builds) {
      if (!b.user) continue;
      const key = `${b.user.id}:${b.segment}`;
      if (!recipientMap.has(key)) {
        recipientMap.set(key, {
          userId: b.user.id,
          email: b.user.email,
          fullName: b.user.fullName,
          segment: b.segment,
        });
      }
    }

    const recipients = Array.from(recipientMap.values()).slice(0, 30);
    const sentLogs: Array<{ toEmail: string; segment: BuildSegment; status: string }> = [];

    for (const recipient of recipients) {
      const html = await render(
        RemarketingEmail({
          customerName: recipient.fullName,
          targetSegment: recipient.segment,
          voucherCode,
          appUrl,
        }),
      );
      const subject = `[TechForge PC] Ưu đãi cấu hình ${recipient.segment} dành riêng cho bạn — Mã ${voucherCode}`;
      const result = await sendAndLogEmail({
        userId: recipient.userId,
        toEmail: recipient.email,
        emailType: "ABANDONED_CART",
        subject,
        html,
      });
      sentLogs.push({
        toEmail: recipient.email,
        segment: recipient.segment,
        status: result.status,
      });
    }

    await recordAuditLog({
      userId: user?.id ?? null,
      role: user?.role ?? "ADMIN",
      action: "SEGMENT_REMARKETING_SENT",
      targetResource: "/api/admin/marketing/segment-remarketing",
      request,
      status: "SUCCESS",
      details: `Gửi remarketing nhóm ${parsed.data.segment}: ${sentLogs.length} email (mã ${voucherCode})`,
    });

    return apiSuccess({
      segment: parsed.data.segment,
      voucherCode,
      sentCount: sentLogs.length,
      sentLogs,
    });
  } catch {
    return apiServerError("Không thể gửi chiến dịch remarketing theo nhóm cấu hình.");
  }
}
