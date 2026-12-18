import { z } from "zod";
import {
  apiConflict,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import {
  AUTH_COOKIE_NAME,
  hashPassword,
  signAuthToken,
} from "@/lib/auth";
import prisma from "@/lib/prisma";

const registerSchema = z.object({
  fullName: z.string().min(2, "Họ tên tối thiểu 2 ký tự").max(80),
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(100),
  phone: z.string().min(8).max(20).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message || "Thông tin đăng ký không hợp lệ.",
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return apiConflict("Email này đã được đăng ký.");
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        email,
        fullName: parsed.data.fullName.trim(),
        phone: parsed.data.phone?.trim() || null,
        passwordHash,
        role: "CUSTOMER",
      },
    });

    const token = signAuthToken({
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    const response = apiSuccess(
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          phone: user.phone,
          role: user.role,
        },
      },
      201,
    );

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("[POST /api/auth/register]", error);
    return apiServerError();
  }
}
