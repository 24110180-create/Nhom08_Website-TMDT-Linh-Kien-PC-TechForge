import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiConflict,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { hashPassword, setAuthCookie, signAuthToken } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, sanitizeNullableText, sanitizeText, verifySameOrigin } from "@/lib/security";
import { recordSecurityEvent } from "@/lib/security-log";

const registerSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ.").max(190),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự.").max(100),
  fullName: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(120),
  phone: z.string().trim().max(20).optional(),
});

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return apiValidationError("Origin không hợp lệ.", undefined, 403);
    }

    const ip = getClientIp(request);
    const rate = await checkRateLimit(`register:${ip}`, 10, 60);
    if (!rate.allowed) {
      await recordSecurityEvent({
        eventType: "RATE_LIMIT_EXCEEDED",
        severity: "HIGH",
        request,
        details: { endpoint: "/api/auth/register" },
      });
      return apiValidationError("Đăng ký quá nhanh, vui lòng thử lại sau 1 phút.", undefined, 429);
    }

    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      await recordSecurityEvent({
        eventType: "VALIDATION_ERROR",
        severity: "LOW",
        request,
        details: { endpoint: "/api/auth/register", issues: parsed.error.issues },
      });
      return apiValidationError("Dữ liệu đăng ký không hợp lệ.", parsed.error.issues, 400);
    }

    const email = parsed.data.email.toLowerCase();
    const fullName = sanitizeText(parsed.data.fullName);
    const phone = sanitizeNullableText(parsed.data.phone);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return apiConflict("Email này đã được sử dụng.");
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName,
        phone,
        role: "CUSTOMER", // Luôn ép role CUSTOMER khi tự đăng ký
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

    const token = signAuthToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    const response = apiSuccess({ user }, 201);
    setAuthCookie(response, token);
    return response;
  } catch {
    return apiServerError("Không thể đăng ký tài khoản lúc này.");
  }
}
