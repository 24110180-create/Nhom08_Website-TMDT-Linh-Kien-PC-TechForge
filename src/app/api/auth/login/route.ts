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
import { recordAuditLog } from "@/lib/audit";
import {
  LOCK_DURATION_MINUTES,
  MAX_FAILED_LOGIN_ATTEMPTS,
  setAuthCookie,
  signAuthToken,
  verifyPassword,
} from "@/lib/auth";
import prisma from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, verifySameOrigin } from "@/lib/security";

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
    const rate = await checkRateLimit(`login:${ip}`, 15, 60);
    if (!rate.allowed) {
      await recordAuditLog({
        action: "LOGIN_RATE_LIMITED",
        targetResource: "/api/auth/login",
        request,
        status: "WARNING",
        details: `IP ${ip} vượt ngưỡng đăng nhập (${rate.limit}/phút)`,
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
      await recordAuditLog({
        action: "LOGIN_FAILED",
        targetResource: "/api/auth/login",
        request,
        status: "FAILURE",
        details: `Email không tồn tại: ${email}`,
      });
      return apiUnauthorized("Email hoặc mật khẩu không chính xác.");
    }

    // Chặn tài khoản đang bị khóa tạm thời do đăng nhập sai >= 5 lần
    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      const minutesLeft = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000);
      await recordAuditLog({
        userId: user.id,
        role: user.role,
        action: "LOGIN_BLOCKED_LOCKED",
        targetResource: "/api/auth/login",
        request,
        status: "WARNING",
        details: `Tài khoản ${email} đang bị khóa còn ${minutesLeft} phút`,
      });
      return apiForbidden(
        `Tài khoản đang bị tạm khóa do nhập sai nhiều lần. Vui lòng thử lại sau ${minutesLeft} phút.`,
      );
    }

    const ok = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!ok) {
      const nextAttempts = user.failedLoginAttempts + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS;

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: nextAttempts,
          lockedUntil: shouldLock
            ? new Date(Date.now() + LOCK_DURATION_MINUTES * 60_000)
            : null,
        },
      });

      await recordAuditLog({
        userId: user.id,
        role: user.role,
        action: shouldLock ? "ACCOUNT_LOCKED" : "LOGIN_FAILED",
        targetResource: "/api/auth/login",
        request,
        status: "FAILURE",
        details: `Sai mật khẩu lần ${nextAttempts} cho ${email}${shouldLock ? ` — khóa ${LOCK_DURATION_MINUTES} phút` : ""}`,
      });

      return apiUnauthorized(
        shouldLock
          ? `Bạn đã nhập sai ${MAX_FAILED_LOGIN_ATTEMPTS} lần. Tài khoản bị khóa tạm ${LOCK_DURATION_MINUTES} phút.`
          : "Email hoặc mật khẩu không chính xác.",
      );
    }

    // Reset bộ đếm lỗi khi đăng nhập thành công
    if (user.failedLoginAttempts > 0 || user.lockedUntil) {
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0, lockedUntil: null },
      });
    }

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: "LOGIN_SUCCESS",
      targetResource: "/api/auth/login",
      request,
      status: "SUCCESS",
      details: `Đăng nhập thành công (${user.role}): ${user.email}`,
    });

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
    setAuthCookie(response, token, request);
    return response;
  } catch {
    return apiServerError("Không thể đăng nhập lúc này.");
  }
}
