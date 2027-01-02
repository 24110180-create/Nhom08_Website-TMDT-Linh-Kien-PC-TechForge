import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { getSessionUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getClientIp } from "@/lib/security";

const eventSchema = z.object({
  eventType: z.enum([
    "page_view",
    "product_view",
    "build_pc_start",
    "add_to_cart",
    "begin_checkout",
    "purchase",
  ]),
  sessionId: z.string().min(4).max(100),
  productId: z.string().optional().nullable(),
  utmSource: z.string().max(100).optional().nullable(),
  utmMedium: z.string().max(100).optional().nullable(),
  utmCampaign: z.string().max(120).optional().nullable(),
  deviceType: z.enum(["Desktop", "Mobile"]).optional(),
});

function normalizeUtmValue(raw: string | null | undefined, maxLen = 100): string | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.\-\s]/g, "")
    .replace(/\s+/g, "_")
    .slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : null;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Sự kiện tracking không hợp lệ.", parsed.error.issues, 400);
    }

    const user = await getSessionUser(request);
    const ip = getClientIp(request);
    const ua = request.headers.get("user-agent") ?? "";
    const inferredDevice =
      parsed.data.deviceType ??
      (/Mobile|Android|iPhone|iPad/i.test(ua) ? "Mobile" : "Desktop");

    const utmSource =
      normalizeUtmValue(parsed.data.utmSource) ||
      normalizeUtmValue(request.cookies.get("tf_utm_source")?.value) ||
      "direct";
    const utmMedium =
      normalizeUtmValue(parsed.data.utmMedium) ||
      normalizeUtmValue(request.cookies.get("tf_utm_medium")?.value);
    const utmCampaign =
      normalizeUtmValue(parsed.data.utmCampaign, 120) ||
      normalizeUtmValue(request.cookies.get("tf_utm_campaign")?.value, 120);

    const event = await prisma.eventLog.create({
      data: {
        sessionId: parsed.data.sessionId,
        userId: user?.id ?? null,
        eventType: parsed.data.eventType,
        productId: parsed.data.productId ?? null,
        utmSource,
        utmMedium,
        utmCampaign,
        deviceType: inferredDevice,
        ipAddress: ip,
      },
      select: { id: true, eventType: true, createdAt: true },
    });

    // Phát hiện nghi vấn click ảo (> 20 page_view / IP / 1 phút)
    if (parsed.data.eventType === "page_view") {
      const oneMinAgo = new Date(Date.now() - 60_000);
      const count = await prisma.eventLog.count({
        where: {
          ipAddress: ip,
          eventType: "page_view",
          createdAt: { gte: oneMinAgo },
        },
      });
      if (count === 21) {
        await recordAuditLog({
          userId: user?.id ?? null,
          role: user?.role ?? null,
          action: "CLICK_FRAUD_DETECTED",
          targetResource: "/api/tracking/event",
          request,
          status: "WARNING",
          details: `IP ${ip} gửi ${count} lượt page_view trong vòng 1 phút (nghi vấn click ảo).`,
        });
      }
    }

    return apiSuccess({ eventId: event.id }, 201);
  } catch {
    return apiServerError("Không thể ghi nhận sự kiện tracking.");
  }
}
