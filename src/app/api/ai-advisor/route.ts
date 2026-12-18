import { z } from "zod";
import type { TargetSegment } from "@/generated/prisma/enums";
import {
  apiRateLimited,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { autoBuildByBudget } from "@/lib/auto-build";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientMeta, recordSecurityLog } from "@/lib/security-log";

const advisorSchema = z.object({
  prompt: z
    .string()
    .min(4, "Vui lòng nhập nhu cầu cấu hình (VD: Tầm 22 triệu chơi Valorant và đồ họa).")
    .max(500),
});

interface ParsedAdvisorIntent {
  budget: number;
  segment: TargetSegment;
  priorities: string[];
  reasoning: string;
}

function parseVietnamesePromptLocally(prompt: string): ParsedAdvisorIntent {
  const lower = prompt.toLowerCase();

  // Extract budget in millions VND (e.g. "22 triệu", "22tr", "22.5 tr", "22m", "22,000,000")
  let budget = 20_000_000;
  const millionMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(?:triệu|trieu|tr\b|m\b|củ|cu\b)/i);
  if (millionMatch) {
    const num = Number(millionMatch[1].replace(",", "."));
    if (Number.isFinite(num) && num >= 5 && num <= 300) {
      budget = Math.round(num * 1_000_000);
    }
  } else {
    const rawNumberMatch = lower.replace(/[.,\s]/g, "").match(/(\d{7,9})/);
    if (rawNumberMatch) {
      const num = Number(rawNumberMatch[1]);
      if (Number.isFinite(num) && num >= 5_000_000 && num <= 300_000_000) {
        budget = num;
      }
    }
  }

  let segment: TargetSegment = "GAMING";
  const isWorkstation =
    /(đồ họa|do hoa|render|blender|premiere|after effects|3d|ai\b|machine learning|kiến trúc|kien truc|workstation|dựng phim|dung phim)/i.test(
      lower,
    );
  const isOffice =
    /(văn phòng|van phong|office|word|excel|kế toán|ke toan|học tập|hoc tap|lướt web|luot web)/i.test(
      lower,
    );
  const isGaming =
    /(game|gaming|valorant|cs2|lol|liên minh|lien minh|gta|elden|aaa|fps|pubg|cyberpunk)/i.test(
      lower,
    );

  if (isWorkstation && !isGaming) {
    segment = "WORKSTATION";
  } else if (isWorkstation && isGaming) {
    segment = budget >= 30_000_000 ? "WORKSTATION" : "GAMING";
  } else if (isOffice && !isGaming) {
    segment = "OFFICE";
  } else {
    segment = budget < 13_000_000 && !isGaming ? "OFFICE" : "GAMING";
  }

  const priorities: string[] = [];
  if (/(nguồn|nguon|psu|dư tải|du tai|ổn định|on dinh)/i.test(lower)) {
    priorities.push("psu_headroom");
  }
  if (/(đồ họa|do hoa|vga|card|gpu|game nặng|aaa|2k|4k)/i.test(lower)) {
    priorities.push("gpu_heavy");
  }
  if (/(render|cpu|code|lập trình|lap trinh|máy ảo|may ao)/i.test(lower)) {
    priorities.push("cpu_heavy");
  }
  if (/(ram|đa nhiệm|da nhiem|32gb|64gb)/i.test(lower)) {
    priorities.push("ram_capacity");
  }

  const budgetTr = (budget / 1_000_000).toFixed(1).replace(/\.0$/, "");
  const reasoning = `Phân tích nhu cầu cục bộ: ngân sách khoảng ${budgetTr} triệu VNĐ, phân khúc ${segment}${priorities.length > 0 ? `, ưu tiên ${priorities.join(", ")}` : ""}. Hệ thống đã đối chiếu kho PostgreSQL và chọn cấu hình tương thích 100%.`;

  return { budget, segment, priorities, reasoning };
}

async function analyzeWithGemini(
  prompt: string,
  apiKey: string,
): Promise<ParsedAdvisorIntent | null> {
  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const systemPrompt = `Bạn là trợ lý tư vấn Build PC của TechForge PC. Phân tích yêu cầu người dùng và trả về DUY NHẤT một JSON hợp lệ (không markdown) với schema:
{
  "budget": number (VND, mặc định 20000000 nếu không rõ),
  "segment": "GAMING" | "WORKSTATION" | "OFFICE",
  "priorities": string[] (ví dụ ["psu_headroom", "gpu_heavy", "cpu_heavy", "ram_capacity"]),
  "reasoning": string (giải thích ngắn gọn bằng tiếng Việt 1-2 câu)
}
Yêu cầu người dùng: ${prompt}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: systemPrompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const cleaned = rawText.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned) as Partial<ParsedAdvisorIntent>;
    if (
      typeof parsed.budget !== "number" ||
      !["GAMING", "WORKSTATION", "OFFICE"].includes(String(parsed.segment))
    ) {
      return null;
    }

    return {
      budget: Math.max(5_000_000, Math.min(300_000_000, parsed.budget)),
      segment: parsed.segment as TargetSegment,
      priorities: Array.isArray(parsed.priorities)
        ? parsed.priorities.map(String)
        : [],
      reasoning:
        typeof parsed.reasoning === "string" && parsed.reasoning.length > 0
          ? parsed.reasoning
          : "Đã phân tích cấu hình tối ưu bằng Gemini AI.",
    };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const meta = getClientMeta(request);
    const rl = await checkRateLimit(`ai:advisor:${meta.ipAddress ?? "local"}`, {
      limit: 20,
      windowSeconds: 60,
    });
    if (!rl.success) {
      await recordSecurityLog({
        eventType: "RATE_LIMIT_EXCEEDED",
        severity: "HIGH",
        request,
        details: { endpoint: "/api/ai-advisor" },
      });
      return apiRateLimited();
    }

    const body = await request.json().catch(() => null);
    const parsed = advisorSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message || "Nội dung tư vấn không hợp lệ.",
      );
    }

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    let mode: "gemini" | "local_demo" = "local_demo";
    let modeLabel = "Chế độ gợi ý thông minh (Demo/Local)";
    let intent: ParsedAdvisorIntent | null = null;

    if (geminiKey) {
      intent = await analyzeWithGemini(parsed.data.prompt, geminiKey);
      if (intent) {
        mode = "gemini";
        modeLabel = "Gemini AI Advisor";
      }
    }

    if (!intent) {
      intent = parseVietnamesePromptLocally(parsed.data.prompt);
    }

    // Always resolve real PostgreSQL hardware via autoBuildByBudget + checkPcCompatibility
    const buildResult = await autoBuildByBudget({
      budget: intent.budget,
      segment: intent.segment,
      priorities: intent.priorities,
    });

    return apiSuccess({
      mode,
      modeLabel,
      intent,
      build: buildResult,
    });
  } catch (error) {
    console.error("[POST /api/ai-advisor]", error);
    return apiServerError();
  }
}
