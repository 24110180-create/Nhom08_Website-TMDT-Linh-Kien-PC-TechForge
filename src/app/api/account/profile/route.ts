import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiServerError,
  apiSuccess,
  apiUnauthorized,
  apiValidationError,
} from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { getSessionUser, hashPassword, verifyPassword } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { sanitizeText, verifySameOrigin } from "@/lib/security";

const patchAccountProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(100).optional(),
  phone: z.string().trim().max(20, "Số điện thoại tối đa 20 ký tự.").optional(),
  currentPassword: z.string().min(1).optional(),
  newPassword: z.string().min(6, "Mật khẩu mới tối thiểu 6 ký tự.").max(100).optional(),
});

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return apiValidationError("Origin không hợp lệ.", undefined, 403);
  }

  const user = await getSessionUser(request);
  if (!user) {
    return apiUnauthorized("Vui lòng đăng nhập để cập nhật hồ sơ.");
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = patchAccountProfileSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message ?? "Dữ liệu cập nhật không hợp lệ.",
        parsed.error.issues,
        400,
      );
    }

    const updateData: {
      fullName?: string;
      phone?: string | null;
      passwordHash?: string;
    } = {};

    if (parsed.data.fullName !== undefined) {
      const cleanedName = sanitizeText(parsed.data.fullName);
      if (cleanedName.length < 2) {
        return apiValidationError("Họ tên không hợp lệ.", undefined, 400);
      }
      updateData.fullName = cleanedName;
    }

    if (parsed.data.phone !== undefined) {
      const cleanedPhone = parsed.data.phone.trim();
      if (cleanedPhone && !/^[0-9+\-\s().]{8,20}$/.test(cleanedPhone)) {
        return apiValidationError("Định dạng số điện thoại không hợp lệ.", undefined, 400);
      }
      updateData.phone = cleanedPhone || null;
    }

    let passwordChanged = false;
    if (parsed.data.newPassword) {
      if (!parsed.data.currentPassword) {
        return apiValidationError("Vui lòng nhập mật khẩu hiện tại.", undefined, 400);
      }
      const existing = await prisma.user.findUnique({
        where: { id: user.id },
        select: { passwordHash: true },
      });
      if (!existing || !(await verifyPassword(parsed.data.currentPassword, existing.passwordHash))) {
        await recordAuditLog({
          userId: user.id,
          role: user.role,
          action: "ACCOUNT_PASSWORD_CHANGE_FAILED",
          targetResource: `/api/account/profile`,
          request,
          status: "WARNING",
          details: "Sai mật khẩu hiện tại khi đổi mật khẩu",
        });
        return apiValidationError("Mật khẩu hiện tại không đúng.", undefined, 400);
      }
      updateData.passwordHash = await hashPassword(parsed.data.newPassword);
      passwordChanged = true;
    }

    if (Object.keys(updateData).length === 0) {
      return apiValidationError("Không có thông tin nào để cập nhật.", undefined, 400);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
      },
    });

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: passwordChanged ? "ACCOUNT_PASSWORD_CHANGED" : "ACCOUNT_PROFILE_UPDATED",
      targetResource: "/api/account/profile",
      request,
      status: "SUCCESS",
      details: passwordChanged
        ? "Khách hàng đổi mật khẩu cá nhân"
        : "Khách hàng cập nhật thông tin liên hệ",
    });

    return apiSuccess({
      profile: updated,
      passwordChanged,
    });
  } catch {
    return apiServerError("Không thể cập nhật hồ sơ lúc này.");
  }
}
