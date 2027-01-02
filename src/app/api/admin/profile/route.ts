import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { hashPassword, requireRole, verifyPassword } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";

const patchProfileSchema = z.object({
  phone: z.string().trim().max(20).optional(),
  currentPassword: z.string().min(1).optional(),
  newPassword: z.string().min(6, "Mật khẩu mới tối thiểu 6 ký tự.").max(100).optional(),
});

export async function GET(request: NextRequest) {
  const { user, response } = await requireRole(
    request,
    ["STAFF", "ADMIN"],
    "/api/admin/profile",
  );
  if (response) return response;

  try {
    const [account, ordersHandled, stockUpdates, productsCreated, myLogs] =
      await Promise.all([
        prisma.user.findUnique({
          where: { id: user.id },
          select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
            role: true,
            createdAt: true,
            updatedAt: true,
          },
        }),
        prisma.auditLog.count({
          where: {
            userId: user.id,
            action: { in: ["ORDER_STATUS_UPDATED", "ORDER_CANCELLED", "ORDER_OVERRIDE_ADMIN"] },
          },
        }),
        prisma.auditLog.count({
          where: {
            userId: user.id,
            action: {
              in: [
                "PRODUCT_STOCK_UPDATED",
                "PRODUCT_STOCK_RESTOCKED",
                "PRODUCT_PRICE_UPDATED",
                "PRODUCT_SPECS_UPDATED",
              ],
            },
          },
        }),
        prisma.auditLog.count({
          where: { userId: user.id, action: "PRODUCT_CREATED" },
        }),
        prisma.auditLog.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          take: 25,
          select: {
            id: true,
            action: true,
            targetResource: true,
            status: true,
            details: true,
            createdAt: true,
          },
        }),
      ]);

    return apiSuccess({
      profile: account
        ? {
            ...account,
            createdAt: account.createdAt.toISOString(),
            updatedAt: account.updatedAt.toISOString(),
          }
        : null,
      metrics: {
        ordersHandled,
        stockUpdates,
        productsCreated,
        totalActions: myLogs.length,
      },
      auditLogs: myLogs.map((l) => ({
        ...l,
        createdAt: l.createdAt.toISOString(),
      })),
    });
  } catch {
    return apiServerError("Không thể tải hồ sơ cá nhân.");
  }
}

export async function PATCH(request: NextRequest) {
  const { user, response } = await requireRole(
    request,
    ["STAFF", "ADMIN"],
    "/api/admin/profile",
  );
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = patchProfileSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message ?? "Dữ liệu cập nhật không hợp lệ.",
        parsed.error.issues,
        400,
      );
    }

    const updateData: { phone?: string | null; passwordHash?: string } = {};

    if (parsed.data.phone !== undefined) {
      const cleaned = sanitizeText(parsed.data.phone);
      updateData.phone = cleaned ? cleaned.replace(/[^\d+\s()-]/g, "") : null;
    }

    if (parsed.data.newPassword) {
      if (!parsed.data.currentPassword) {
        return apiValidationError(
          "Vui lòng nhập mật khẩu hiện tại để đổi mật khẩu.",
          undefined,
          400,
        );
      }
      const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { passwordHash: true },
      });
      if (!dbUser || !(await verifyPassword(parsed.data.currentPassword, dbUser.passwordHash))) {
        return apiValidationError("Mật khẩu hiện tại không đúng.", undefined, 400);
      }
      updateData.passwordHash = await hashPassword(parsed.data.newPassword);
    }

    if (Object.keys(updateData).length === 0) {
      return apiValidationError("Không có thông tin thay đổi.", undefined, 400);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: { id: true, phone: true, updatedAt: true },
    });

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: parsed.data.newPassword ? "PROFILE_PASSWORD_CHANGED" : "PROFILE_PHONE_UPDATED",
      targetResource: "/api/admin/profile",
      request,
      status: "SUCCESS",
      details: parsed.data.newPassword
        ? "Đổi mật khẩu tài khoản nội bộ thành công."
        : `Cập nhật SĐT cá nhân: ${updated.phone ?? "(trống)"}`,
    });

    return apiSuccess({
      phone: updated.phone,
      passwordChanged: Boolean(parsed.data.newPassword),
    });
  } catch {
    return apiServerError("Không thể cập nhật hồ sơ cá nhân.");
  }
}
