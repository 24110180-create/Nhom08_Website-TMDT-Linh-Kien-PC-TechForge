import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";
import { getAuthUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";

export const ALLOWED_EVENTS = [
  "page_view",
  "product_view",
  "build_pc_start",
  "build_pc_complete",
  "build_pc_share",
  "add_to_cart",
  "begin_checkout",
  "purchase",
] as const;

const eventSchema = z.object({
  sessionId: z.string().min(4).max(80),
  eventName: z.enum(ALLOWED_EVENTS),
  pagePath: z.string().max(300).optional(),
  productId: z.string().max(80).optional(),
  utmSource: z.string().max(60).optional().nullable(),
  utmCampaign: z.string().max(80).optional().nullable(),
  deviceType: z.enum(["Desktop", "Mobile", "Tablet"]).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

function inferDeviceType(userAgent?: string | null): "Desktop" | "Mobile" | "Tablet" {
  const ua = (userAgent || "").toLowerCase();
  if (/ipad|tablet/.test(ua)) return "Tablet";
  if (/mobi|android|iphone/.test(ua)) return "Mobile";
  return "Desktop";
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Sự kiện tracking không hợp lệ.");
    }

    const user = getAuthUser(request);
    const ua = request.headers.get("user-agent");
    const deviceType = parsed.data.deviceType ?? inferDeviceType(ua);

    const created = await prisma.eventLog.create({
      data: {
        sessionId: sanitizeText(parsed.data.sessionId, 80),
        userId: user?.sub ?? null,
        eventName: parsed.data.eventName,
        pagePath: parsed.data.pagePath
          ? sanitizeText(parsed.data.pagePath, 300)
          : null,
        productId: parsed.data.productId
          ? sanitizeText(parsed.data.productId, 80)
          : null,
        utmSource: parsed.data.utmSource
          ? sanitizeText(parsed.data.utmSource, 60)
          : "direct",
        utmCampaign: parsed.data.utmCampaign
          ? sanitizeText(parsed.data.utmCampaign, 80)
          : null,
        deviceType,
        metadata: (parsed.data.metadata ?? undefined) as
          | Prisma.InputJsonValue
          | undefined,
      },
    });

    return apiSuccess({ id: created.id, eventName: created.eventName }, 201);
  } catch (error) {
    console.error("[POST /api/events]", error);
    return apiServerError();
  }
}
