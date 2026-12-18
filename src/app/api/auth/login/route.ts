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
import { getClientMeta, recordSecurityLog } from "@/lib/security-log";

const loginSchema = z.object({
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(4, "Mật khẩu tối thiểu 4 ký tự"),
});

export async function POST(request: Request) {
  try {
    const meta = getClientMeta(request);
    const rl = await checkRateLimit(`auth:login:${meta.ipAddress ?? "local"}`, {
      limit: 20,
      windowSeconds: 60,
    });
    if (!rl.success) {
      await recordSecurityLog({
        eventType: "RATE_LIMIT_EXCEEDED",
        severity: "HIGH",
        request,
        details: { endpoint: "/api/auth/login" },
      });
      return apiRateLimited();
    }

    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message || "Dữ liệu đăng nhập không hợp lệ.",
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.isActive) {
      await recordSecurityLog({
        eventType: "LOGIN_FAILED",
        severity: "MEDIUM",
        request,
        details: { email, reason: "USER_NOT_FOUND_OR_INACTIVE" },
      });
      return apiUnauthorized("Email hoặc mật khẩu không chính xác.");
    }

    const ok = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!ok) {
      await recordSecurityLog({
        userId: user.id,
        eventType: "LOGIN_FAILED",
        severity: "MEDIUM",
        request,
        details: { email, reason: "INVALID_PASSWORD" },
      });
      return apiUnauthorized("Email hoặc mật khẩu không chính xác.");
    }

    const tokenPayload = {
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    };
    const token = signAuthToken(tokenPayload);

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
      sameSite: "lax",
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
