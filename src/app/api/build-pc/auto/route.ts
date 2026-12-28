import type { NextRequest } from "next/server";
import { z } from "zod";
import { TargetSegment } from "@/generated/prisma/client";
import {
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { buildRecommendedConfiguration } from "@/lib/pc-builder-service";

const autoBuildSchema = z.object({
  budgetVnd: z.number().min(5_000_000).max(500_000_000),
  purpose: z.nativeEnum(TargetSegment).default(TargetSegment.GAMING),
  preference: z.string().max(300).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = autoBuildSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Tham số dựng cấu hình tự động không hợp lệ.", parsed.error.issues, 400);
    }

    const result = await buildRecommendedConfiguration({
      budgetVnd: parsed.data.budgetVnd,
      purpose: parsed.data.purpose,
      preference: parsed.data.preference,
      useAi: false,
    });

    return apiSuccess(result);
  } catch {
    return apiServerError("Không thể dựng cấu hình tự động.");
  }
}
