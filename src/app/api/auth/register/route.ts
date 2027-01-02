import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiConflict,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { hashPassword, setAuthCookie, signAuthToken } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { sanitizeNullableText, sanitizeText, verifySameOrigin } from "@/lib/security";

const registerSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ.").max(190),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự.").max(100),
  fullName: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(120),
  phone: z.string().trim().max(20).optional(),
});

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return apiValidationError("Origin không hợp lệ.", undefined, 403);
    }

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const rate = await checkRateLimit(`register:${ip}`, 10, 60);
    if (!rate.allowed) {
      return apiValidationError("Đăng ký quá nhanh, vui lòng thử lại sau ít phút.", undefined, 429);
    }

    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Dữ liệu đăng ký không hợp lệ.", parsed.error.issues, 400);
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return apiConflict("Email này đã được đăng ký.");
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName: sanitizeText(parsed.data.fullName),
        phone: sanitizeNullableText(parsed.data.phone),
        role: "CUSTOMER",
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    });

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: "USER_REGISTERED",
      targetResource: "/api/auth/register",
      request,
      status: "SUCCESS",
      details: `Đăng ký tài khoản mới: ${user.email}`,
    });

    const token = signAuthToken({
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });
    const response = apiSuccess({ user }, 201);
    setAuthCookie(response, token, request);
    return response;
  } catch {
    return apiServerError("Không thể đăng ký tài khoản lúc này.");
  }
}
