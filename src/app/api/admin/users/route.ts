import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiNotFound, apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

const patchSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["CUSTOMER", "STAFF", "ADMIN"]).optional(),
  unlock: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["ADMIN"], "/api/admin/users");
  if (response) return response;

  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        failedLoginAttempts: true,
        lockedUntil: true,
        createdAt: true,
        _count: { select: { orders: true, pcBuilds: true } },
      },
    });
    return apiSuccess({
      users: users.map((u) => ({
        ...u,
        lockedUntil: u.lockedUntil?.toISOString() ?? null,
        createdAt: u.createdAt.toISOString(),
        ordersCount: u._count.orders,
        buildsCount: u._count.pcBuilds,
      })),
    });
  } catch {
    return apiServerError("Không thể tải danh sách người dùng.");
  }
}

export async function PATCH(request: NextRequest) {
  const { user: admin, response } = await requireRole(request, ["ADMIN"], "/api/admin/users");
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return apiValidationError("Dữ liệu cập nhật user không hợp lệ.", parsed.error.issues, 400);

    const target = await prisma.user.findUnique({ where: { id: parsed.data.id } });
    if (!target) return apiNotFound("Không tìm thấy tài khoản.");

    const updated = await prisma.user.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.role ? { role: parsed.data.role } : {}),
        ...(parsed.data.unlock ? { failedLoginAttempts: 0, lockedUntil: null } : {}),
      },
      select: { id: true, email: true, role: true, failedLoginAttempts: true, lockedUntil: true },
    });

    await recordAuditLog({
      userId: admin.id,
      role: admin.role,
      action: parsed.data.unlock ? "USER_UNLOCKED" : "USER_ROLE_CHANGED",
      targetResource: `/api/admin/users/${target.id}`,
      request,
      status: "SUCCESS",
      details: `${target.email}: role ${target.role}→${updated.role}${parsed.data.unlock ? " (mở khóa)" : ""}`,
    });

    return apiSuccess({ user: updated });
  } catch {
    return apiServerError("Không thể cập nhật tài khoản.");
  }
}
