import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

const createSchema = z.object({
  code: z.string().trim().min(3).max(40),
  discountType: z.enum(["PERCENT", "FIXED"]),
  discountValue: z.number().positive(),
  minOrderAmount: z.number().min(0).default(0),
  maxDiscount: z.number().positive().optional().nullable(),
  usageLimit: z.number().int().min(1).default(100),
  daysValid: z.number().int().min(1).max(365).default(30),
});

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["ADMIN"], "/api/admin/vouchers");
  if (response) return response;

  try {
    const vouchers = await prisma.voucher.findMany({ orderBy: { endAt: "desc" } });
    return apiSuccess({
      vouchers: vouchers.map((v) => ({
        ...v,
        discountValue: Number(v.discountValue),
        minOrderAmount: Number(v.minOrderAmount),
        maxDiscount: v.maxDiscount ? Number(v.maxDiscount) : null,
        startAt: v.startAt.toISOString(),
        endAt: v.endAt.toISOString(),
      })),
    });
  } catch {
    return apiServerError("Không thể tải danh sách Voucher.");
  }
}

export async function POST(request: NextRequest) {
  const { response } = await requireRole(request, ["ADMIN"], "/api/admin/vouchers");
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return apiValidationError("Dữ liệu Voucher không hợp lệ.", parsed.error.issues, 400);

    const now = new Date();
    const created = await prisma.voucher.create({
      data: {
        code: parsed.data.code.toUpperCase(),
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        minOrderAmount: parsed.data.minOrderAmount,
        maxDiscount: parsed.data.maxDiscount ?? null,
        usageLimit: parsed.data.usageLimit,
        startAt: now,
        endAt: new Date(now.getTime() + parsed.data.daysValid * 86_400_000),
        isActive: true,
      },
    });
    return apiSuccess({ voucher: created }, 201);
  } catch {
    return apiServerError("Không thể tạo Voucher (có thể trùng mã).");
  }
}
