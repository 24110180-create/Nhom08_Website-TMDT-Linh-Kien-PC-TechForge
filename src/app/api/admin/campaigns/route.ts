import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { sanitizeText, slugify } from "@/lib/security";

const createSchema = z.object({
  name: z.string().trim().min(3).max(150),
  description: z.string().trim().min(5).max(500),
  utmCampaign: z.string().trim().min(2).max(100),
  discountBadge: z.string().trim().min(2).max(50),
  bannerUrl: z.string().trim().default("/images/banners/banner-campaign-gaming.jpg"),
  daysValid: z.number().int().min(1).max(180).default(30),
});

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["ADMIN"], "/api/admin/campaigns");
  if (response) return response;

  try {
    const [campaigns, emailLogs] = await Promise.all([
      prisma.campaign.findMany({ orderBy: { startAt: "desc" } }),
      prisma.emailLog.findMany({ orderBy: { sentAt: "desc" }, take: 20 }),
    ]);
    return apiSuccess({
      campaigns: campaigns.map((c) => ({
        ...c,
        startAt: c.startAt.toISOString(),
        endAt: c.endAt.toISOString(),
      })),
      emailLogs: emailLogs.map((e) => ({
        ...e,
        sentAt: e.sentAt.toISOString(),
      })),
    });
  } catch {
    return apiServerError("Không thể tải danh sách chiến dịch.");
  }
}

export async function POST(request: NextRequest) {
  const { response } = await requireRole(request, ["ADMIN"], "/api/admin/campaigns");
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return apiValidationError("Dữ liệu chiến dịch không hợp lệ.", parsed.error.issues, 400);

    const now = new Date();
    const created = await prisma.campaign.create({
      data: {
        name: sanitizeText(parsed.data.name),
        slug: `${slugify(parsed.data.name)}-${Math.floor(Date.now() / 1000) % 10000}`,
        description: sanitizeText(parsed.data.description),
        utmCampaign: slugify(parsed.data.utmCampaign).replace(/-/g, "_"),
        discountBadge: sanitizeText(parsed.data.discountBadge),
        bannerUrl: parsed.data.bannerUrl,
        startAt: now,
        endAt: new Date(now.getTime() + parsed.data.daysValid * 86_400_000),
        isActive: true,
      },
    });
    return apiSuccess({ campaign: created }, 201);
  } catch {
    return apiServerError("Không thể tạo chiến dịch mới.");
  }
}
