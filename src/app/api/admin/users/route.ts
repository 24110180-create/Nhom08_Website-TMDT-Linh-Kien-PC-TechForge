import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { z } from "zod";
import type { Prisma, Role } from "@/generated/prisma/client";
import {
  apiConflict,
  apiForbidden,
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { hashPassword, requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";

const ROLES = ["CUSTOMER", "STAFF", "ADMIN"] as const;

const createUserSchema = z.object({
  fullName: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(120),
  email: z.string().trim().email("Email không hợp lệ.").max(160),
  phone: z.string().trim().max(20).optional().nullable(),
  role: z.enum(ROLES),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự.").max(100),
});

const patchUserSchema = z.object({
  id: z.string().min(1),
  role: z.enum(ROLES).optional(),
  unlock: z.boolean().optional(),
  action: z.enum(["ROLE", "LOCK", "UNLOCK", "RESET_PASSWORD"]).optional(),
  duration: z.enum(["1h", "24h", "permanent"]).optional(),
  reason: z.string().trim().max(400).optional(),
  newPassword: z.string().min(6, "Mật khẩu mới tối thiểu 6 ký tự.").max(100).optional(),
});

function generateTempPassword(): string {
  // Mật khẩu tạm ngẫu nhiên 10 ký tự dễ đọc (bỏ O/0/I/l)
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(10);
  let out = "TF#";
  for (let i = 0; i < 8; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["ADMIN"], "/api/admin/users");
  if (response) return response;

  try {
    const sp = request.nextUrl.searchParams;
    const q = sp.get("q")?.trim() ?? "";
    const roleFilter = sp.get("role")?.trim().toUpperCase() ?? "ALL";
    const statusFilter = sp.get("status")?.trim().toUpperCase() ?? "ALL";
    const sort = sp.get("sort")?.trim().toLowerCase() ?? "newest";
    const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(sp.get("pageSize") ?? 10) || 10));
    const now = new Date();

    const where: Prisma.UserWhereInput = {};
    if (roleFilter !== "ALL" && ROLES.includes(roleFilter as Role)) {
      where.role = roleFilter as Role;
    }
    if (statusFilter === "LOCKED") {
      where.lockedUntil = { gt: now };
    } else if (statusFilter === "ACTIVE") {
      where.OR = [{ lockedUntil: null }, { lockedUntil: { lte: now } }];
    }
    if (q) {
      const searchCond: Prisma.UserWhereInput[] = [
        { fullName: { contains: q } },
        { email: { contains: q } },
        { phone: { contains: q } },
      ];
      if (where.OR) {
        where.AND = [{ OR: where.OR }, { OR: searchCond }];
        delete where.OR;
      } else {
        where.OR = searchCond;
      }
    }

    const [
      allUsersForKpi,
      matchedUsers,
    ] = await Promise.all([
      prisma.user.findMany({
        select: { role: true, lockedUntil: true },
      }),
      prisma.user.findMany({
        where,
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
          orders: {
            where: { status: { not: "CANCELLED" } },
            select: { totalAmount: true },
          },
        },
      }),
    ]);

    const kpi = {
      total: allUsersForKpi.length,
      customers: allUsersForKpi.filter((u) => u.role === "CUSTOMER").length,
      staff: allUsersForKpi.filter((u) => u.role === "STAFF").length,
      admins: allUsersForKpi.filter((u) => u.role === "ADMIN").length,
      locked: allUsersForKpi.filter((u) => u.lockedUntil && u.lockedUntil.getTime() > now.getTime()).length,
    };

    const enriched = matchedUsers.map((u) => {
      const isLocked = Boolean(u.lockedUntil && u.lockedUntil.getTime() > now.getTime());
      const totalSpend = u.orders.reduce((sum, o) => sum + Number(o.totalAmount), 0);
      return {
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        phone: u.phone,
        role: u.role,
        failedLoginAttempts: u.failedLoginAttempts,
        lockedUntil: u.lockedUntil?.toISOString() ?? null,
        isLocked,
        createdAt: u.createdAt.toISOString(),
        ordersCount: u._count.orders,
        buildsCount: u._count.pcBuilds,
        totalSpend,
      };
    });

    if (sort === "spend_desc") {
      enriched.sort((a, b) => b.totalSpend - a.totalSpend);
    } else if (sort === "orders_desc") {
      enriched.sort((a, b) => b.ordersCount - a.ordersCount);
    }

    const total = enriched.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const paged = enriched.slice((safePage - 1) * pageSize, safePage * pageSize);

    return apiSuccess({
      kpi,
      page: safePage,
      pageSize,
      total,
      totalPages,
      users: paged,
    });
  } catch {
    return apiServerError("Không thể tải danh sách người dùng.");
  }
}

export async function POST(request: NextRequest) {
  const { user: admin, response } = await requireRole(request, ["ADMIN"], "/api/admin/users");
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message ?? "Dữ liệu tạo tài khoản không hợp lệ.",
        parsed.error.issues,
        400,
      );
    }

    const emailLower = parsed.data.email.toLowerCase();
    const exists = await prisma.user.findUnique({ where: { email: emailLower }, select: { id: true } });
    if (exists) {
      return apiConflict(`Email "${emailLower}" đã tồn tại trên hệ thống.`);
    }

    const cleanName = sanitizeText(parsed.data.fullName);
    const cleanPhone = parsed.data.phone ? sanitizeText(parsed.data.phone).replace(/[^\d+\s()-]/g, "") : null;
    const passwordHash = await hashPassword(parsed.data.password);

    const created = await prisma.user.create({
      data: {
        email: emailLower,
        fullName: cleanName,
        phone: cleanPhone || null,
        role: parsed.data.role,
        passwordHash,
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
      userId: admin.id,
      role: admin.role,
      action: "USER_CREATED_BY_ADMIN",
      targetResource: `/api/admin/users/${created.id}`,
      request,
      status: "SUCCESS",
      details: `Admin tạo tài khoản mới ${created.email} (Role: ${created.role}, Họ tên: ${created.fullName})`,
    });

    return apiSuccess(
      {
        user: {
          ...created,
          createdAt: created.createdAt.toISOString(),
        },
      },
      201,
    );
  } catch {
    return apiServerError("Không thể tạo tài khoản lúc này.");
  }
}

export async function PATCH(request: NextRequest) {
  const { user: admin, response } = await requireRole(request, ["ADMIN"], "/api/admin/users");
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message ?? "Dữ liệu cập nhật user không hợp lệ.",
        parsed.error.issues,
        400,
      );
    }

    const target = await prisma.user.findUnique({ where: { id: parsed.data.id } });
    if (!target) return apiNotFound("Không tìm thấy tài khoản.");

    const isSelf = target.id === admin.id;
    const action =
      parsed.data.action ??
      (parsed.data.unlock ? "UNLOCK" : parsed.data.role ? "ROLE" : null);

    if (!action) {
      return apiValidationError("Thiếu hành động cập nhật tài khoản.", undefined, 400);
    }

    const reasonClean = parsed.data.reason ? sanitizeText(parsed.data.reason) : "";

    // Chặn Admin tự khóa hoặc tự hạ quyền chính mình
    if (action === "LOCK") {
      if (isSelf) {
        return apiForbidden("Bạn không thể tự khóa tài khoản Quản trị viên đang đăng nhập.");
      }
      if (!reasonClean) {
        return apiValidationError("Vui lòng nhập lý do khóa tài khoản.", undefined, 400);
      }

      const dur = parsed.data.duration ?? "24h";
      const lockedUntil =
        dur === "1h"
          ? new Date(Date.now() + 3_600_000)
          : dur === "24h"
            ? new Date(Date.now() + 86_400_000)
            : new Date("2099-12-31T23:59:59.000Z");

      const durLabel =
        dur === "1h" ? "1 giờ" : dur === "24h" ? "24 giờ" : "Vô thời hạn";

      const updated = await prisma.user.update({
        where: { id: target.id },
        data: { lockedUntil },
        select: { id: true, email: true, role: true, failedLoginAttempts: true, lockedUntil: true },
      });

      await recordAuditLog({
        userId: admin.id,
        role: admin.role,
        action: "USER_LOCKED_BY_ADMIN",
        targetResource: `/api/admin/users/${target.id}`,
        request,
        status: "WARNING",
        details: `Khóa tài khoản ${target.email} (${durLabel}) · Lý do: ${reasonClean}`,
      });

      return apiSuccess({
        user: {
          ...updated,
          isLocked: true,
          lockedUntil: updated.lockedUntil?.toISOString() ?? null,
        },
      });
    }

    if (action === "UNLOCK") {
      const updated = await prisma.user.update({
        where: { id: target.id },
        data: { failedLoginAttempts: 0, lockedUntil: null },
        select: { id: true, email: true, role: true, failedLoginAttempts: true, lockedUntil: true },
      });

      await recordAuditLog({
        userId: admin.id,
        role: admin.role,
        action: "USER_UNLOCKED",
        targetResource: `/api/admin/users/${target.id}`,
        request,
        status: "SUCCESS",
        details: `Mở khóa tài khoản ${target.email}${reasonClean ? ` · Ghi chú: ${reasonClean}` : ""}`,
      });

      return apiSuccess({
        user: {
          ...updated,
          isLocked: false,
          lockedUntil: null,
        },
      });
    }

    if (action === "RESET_PASSWORD") {
      const tempPassword = parsed.data.newPassword?.trim() || generateTempPassword();
      const passwordHash = await hashPassword(tempPassword);

      await prisma.user.update({
        where: { id: target.id },
        data: {
          passwordHash,
          failedLoginAttempts: 0,
        },
      });

      // TUYỆT ĐỐI không ghi mật khẩu vào audit_logs!
      await recordAuditLog({
        userId: admin.id,
        role: admin.role,
        action: "USER_PASSWORD_RESET_BY_ADMIN",
        targetResource: `/api/admin/users/${target.id}`,
        request,
        status: "WARNING",
        details: `Admin đặt lại mật khẩu tạm cho ${target.email}${reasonClean ? ` · Lý do: ${reasonClean}` : ""}`,
      });

      return apiSuccess({
        id: target.id,
        email: target.email,
        tempPassword,
      });
    }

    // action === "ROLE"
    if (!parsed.data.role) {
      return apiValidationError("Vui lòng chọn vai trò mới.", undefined, 400);
    }
    if (isSelf && parsed.data.role !== "ADMIN") {
      return apiForbidden("Bạn không thể tự hạ quyền tài khoản Quản trị viên đang đăng nhập.");
    }

    const updated = await prisma.user.update({
      where: { id: target.id },
      data: { role: parsed.data.role },
      select: { id: true, email: true, role: true, failedLoginAttempts: true, lockedUntil: true },
    });

    await recordAuditLog({
      userId: admin.id,
      role: admin.role,
      action: "USER_ROLE_CHANGED",
      targetResource: `/api/admin/users/${target.id}`,
      request,
      status: target.role !== updated.role ? "WARNING" : "SUCCESS",
      details: `Đổi quyền ${target.email}: ${target.role} → ${updated.role}${reasonClean ? ` · Lý do: ${reasonClean}` : ""}`,
    });

    return apiSuccess({
      user: {
        ...updated,
        lockedUntil: updated.lockedUntil?.toISOString() ?? null,
      },
    });
  } catch {
    return apiServerError("Không thể cập nhật tài khoản.");
  }
}
