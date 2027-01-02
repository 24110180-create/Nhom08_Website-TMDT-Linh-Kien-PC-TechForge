import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiNotFound, apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";
import prisma from "@/lib/prisma";

const validateSchema = z.object({
  code: z.string().trim().min(1, "Vui lòng nhập mã Voucher."),
  subtotal: z.number().min(0),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = validateSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Dữ liệu kiểm tra Voucher không hợp lệ.", parsed.error.issues, 400);
    }

    const code = parsed.data.code.toUpperCase();
    const voucher = await prisma.voucher.findUnique({ where: { code } });
    if (!voucher || !voucher.isActive) {
      return apiNotFound("Mã Voucher không tồn tại hoặc đã ngừng áp dụng.");
    }

    const now = new Date();
    if (voucher.startAt > now || voucher.endAt < now) {
      return apiValidationError("Mã Voucher đã hết hạn hoặc chưa đến thời gian sử dụng.", undefined, 400);
    }

    if (voucher.usedCount >= voucher.usageLimit) {
      return apiValidationError("Mã Voucher đã hết lượt sử dụng.", undefined, 400);
    }

    const minOrder = Number(voucher.minOrderAmount);
    if (parsed.data.subtotal < minOrder) {
      return apiValidationError(
        `Đơn hàng tối thiểu ${new Intl.NumberFormat("vi-VN").format(minOrder)} ₫ để dùng mã này.`,
        undefined,
        400,
      );
    }

    const value = Number(voucher.discountValue);
    let discountAmount =
      voucher.discountType === "PERCENT"
        ? Math.round((parsed.data.subtotal * value) / 100)
        : Math.round(value);

    if (voucher.maxDiscount) {
      discountAmount = Math.min(discountAmount, Number(voucher.maxDiscount));
    }
    discountAmount = Math.min(discountAmount, parsed.data.subtotal);

    return apiSuccess({
      voucher: {
        id: voucher.id,
        code: voucher.code,
        discountType: voucher.discountType,
        discountValue: value,
        minOrderAmount: minOrder,
        maxDiscount: voucher.maxDiscount ? Number(voucher.maxDiscount) : null,
        remainingUses: Math.max(0, voucher.usageLimit - voucher.usedCount),
      },
      discountAmount,
    });
  } catch {
    return apiServerError("Không thể kiểm tra mã Voucher.");
  }
}
