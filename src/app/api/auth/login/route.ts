import { z } from "zod";
import {
  apiRateLimited,
  apiServerError,
  apiSuccess,
  apiUnauthorized,
  apiValidationError,
} from "@/lib/api-response";
import {
  AUTH_COOKIE_NAME,
  signAuthToken,
  verifyPassword,
} from "@/lib/auth";
import prisma from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { enforceCsrfOrigin } from "@/lib/security";
import { getClientMeta, recordSecurityLog } from "@/lib/security-log";

const loginSchema = z.object({
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(4, "Mật khẩu tối thiểu 4 ký tự"),
});

export async function POST(request: Request) {
  try {
    const csrfError = await enforceCsrfOrigin(request);
    if (csrfError) return csrfError;

    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message || "Dữ liệu đăng nhập không hợp lệ.",
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const meta = getClientMeta(request);
    const rlKey = `auth:login:fail:${meta.ipAddress ?? "local"}:${email}`;

    // Check existing failed attempts window (max 5 failed attempts / 5 minutes)
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.isActive) {
      const rl = await checkRateLimit(rlKey, { limit: 5, windowSeconds: 300 });
      await recordSecurityLog({
        eventType: rl.success ? "LOGIN_FAILED" : "RATE_LIMIT_EXCEEDED",
        severity: rl.success ? "MEDIUM" : "HIGH",
        request,
        details: {
          email,
          reason: rl.success ? "USER_NOT_FOUND_OR_INACTIVE" : "TOO_MANY_LOGIN_ATTEMPTS",
          remaining: rl.remaining,
        },
      });
      if (!rl.success) {
        return apiRateLimited(
          "Đăng nhập sai quá 5 lần trong 5 phút. Tài khoản tạm khóa thử lại sau.",
        );
      }
      return apiUnauthorized("Email hoặc mật khẩu không chính xác.");
    }

    const ok = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!ok) {
      const rl = await checkRateLimit(rlKey, { limit: 5, windowSeconds: 300 });
      await recordSecurityLog({
        userId: user.id,
        eventType: rl.success ? "LOGIN_FAILED" : "RATE_LIMIT_EXCEEDED",
        severity: rl.success ? "MEDIUM" : "HIGH",
        request,
        details: {
          email,
          reason: rl.success ? "INVALID_PASSWORD" : "TOO_MANY_LOGIN_ATTEMPTS",
          remaining: rl.remaining,
        },
      });
      if (!rl.success) {
        return apiRateLimited(
          "Đăng nhập sai quá 5 lần trong 5 phút. Vui lòng thử lại sau 5 phút.",
        );
      }
      return apiUnauthorized("Email hoặc mật khẩu không chính xác.");
    }

    const token = signAuthToken({
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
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

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("[POST /api/auth/login]", error);
    return apiServerError();
  }
}
