import type { NextRequest } from "next/server";
import { z } from "zod";
import { TargetSegment } from "@/generated/prisma/client";
import {
  apiRateLimited,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { buildRecommendedConfiguration } from "@/lib/pc-builder-service";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, sanitizeText } from "@/lib/security";

const aiAdvisorSchema = z.object({
  budgetVnd: z.number().min(5_000_000).max(500_000_000),
  purpose: z.nativeEnum(TargetSegment).default(TargetSegment.GAMING),
  preference: z.string().max(400).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rate = await checkRateLimit(`ai-advisor:${ip}`, 15, 60);
    if (!rate.allowed) {
      return apiRateLimited("Bạn đang gửi yêu cầu AI Advisor quá nhanh. Vui lòng thử lại sau.");
    }

    const body = await request.json().catch(() => null);
    const parsed = aiAdvisorSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Ngân sách hoặc nhu cầu không hợp lệ.", parsed.error.issues, 400);
    }

    const result = await buildRecommendedConfiguration({
      budgetVnd: parsed.data.budgetVnd,
      purpose: parsed.data.purpose,
      preference: parsed.data.preference ? sanitizeText(parsed.data.preference) : undefined,
      useAi: true,
    });

    return apiSuccess(result);
  } catch {
    return apiServerError("Không thể tư vấn cấu hình lúc này.");
  }
}
