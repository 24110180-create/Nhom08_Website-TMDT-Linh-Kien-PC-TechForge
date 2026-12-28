import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiForbidden,
  apiRateLimited,
  apiServerError,
  apiSuccess,
  apiUnauthorized,
  apiValidationError,
} from "@/lib/api-response";
import { setAuthCookie, signAuthToken, verifyPassword } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, verifySameOrigin } from "@/lib/security";
import { recordSecurityEvent } from "@/lib/security-log";

const loginSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ."),
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
});

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return apiValidationError("Origin không hợp lệ.", undefined, 403);
    }

    const ip = getClientIp(request);
    const rate = await checkRateLimit(`login:${ip}`, 8, 60);
    if (!rate.allowed) {
      await recordSecurityEvent({
        eventType: "RATE_LIMIT_EXCEEDED",
        severity: "HIGH",
        request,
        details: { endpoint: "/api/auth/login", limit: rate.limit },
      });
      return apiRateLimited("Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau 1 phút.");
    }

    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Vui lòng nhập email và mật khẩu hợp lệ.", parsed.error.issues, 400);
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      await recordSecurityEvent({
        eventType: "LOGIN_FAILED",
        severity: "MEDIUM",
        request,
        details: { email, reason: "USER_NOT_FOUND" },
      });
      return apiUnauthorized("Email hoặc mật khẩu không chính xác.");
    }

    if (!user.isActive) {
      return apiForbidden("Tài khoản của bạn hiện đang bị khóa.");
    }

    const passwordOk = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!passwordOk) {
      await recordSecurityEvent({
        userId: user.id,
        eventType: "LOGIN_FAILED",
        severity: "MEDIUM",
        request,
        details: { email, reason: "WRONG_PASSWORD" },
      });
      return apiUnauthorized("Email hoặc mật khẩu không chính xác.");
    }

    const token = signAuthToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    const response = apiSuccess({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
      },
    });
    setAuthCookie(response, token);
    return response;
  } catch {
    return apiServerError("Không thể đăng nhập lúc này.");
  }
}
