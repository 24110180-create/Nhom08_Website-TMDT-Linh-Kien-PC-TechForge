import { z } from "zod";
import type { TargetSegment } from "@/generated/prisma/enums";
import { apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";
import { autoBuildByBudget } from "@/lib/auto-build";

const autoBuildSchema = z.object({
  budget: z.number().min(5_000_000, "Ngân sách tối thiểu 5.000.000₫").max(300_000_000),
  segment: z.enum(["GAMING", "WORKSTATION", "OFFICE"]).optional(),
  priorities: z.array(z.string()).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = autoBuildSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message || "Thông số ngân sách không hợp lệ.",
      );
    }

    const result = await autoBuildByBudget({
      budget: parsed.data.budget,
      segment: parsed.data.segment as TargetSegment | undefined,
      priorities: parsed.data.priorities,
    });

    return apiSuccess(result);
  } catch (error) {
    console.error("[POST /api/build-pc/auto]", error);
    return apiServerError(
      error instanceof Error ? error.message : "Không thể gợi ý cấu hình tự động.",
    );
  }
}
