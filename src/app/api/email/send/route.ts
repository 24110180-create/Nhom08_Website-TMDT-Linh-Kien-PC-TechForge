import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import {
  buildOrderConfirmHtml,
  buildRemarketingHtml,
  sendEmailWithFallback,
} from "@/lib/email-service";
import prisma from "@/lib/prisma";
import { sanitizeText } from "@/lib/security";

const emailRequestSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("order_confirm"),
    orderId: z.string().optional(),
    orderCode: z.string().optional(),
    to: z.string().trim().email().optional(),
  }),
  z.object({
    type: z.literal("remarketing"),
    to: z.string().trim().email(),
    customerName: z.string().trim().min(2).max(120).default("Quý khách"),
    segment: z.string().trim().default("GAMING"),
    shareCode: z.string().trim().optional(),
    voucherCode: z.string().trim().default("TECHFORGE-VIP500"),
    discountText: z
      .string()
      .trim()
      .default("Giảm ngay 500.000 ₫ cho đơn Build PC hoàn chỉnh"),
  }),
]);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = emailRequestSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Tham số gửi email không hợp lệ.", parsed.error.issues, 400);
    }

    if (parsed.data.type === "order_confirm") {
      const { orderId, orderCode, to } = parsed.data;
      if (!orderId && !orderCode) {
        return apiValidationError("Vui lòng truyền orderId hoặc orderCode.");
      }

      const order = await prisma.order.findFirst({
        where: orderId ? { id: orderId } : { orderCode },
        include: {
          items: { include: { product: { select: { name: true } } } },
        },
      });

      if (!order) {
        return apiNotFound("Không tìm thấy đơn hàng để gửi email xác nhận.");
      }

      const recipient = to || order.customerEmail;
      if (!recipient) {
        return apiValidationError("Đơn hàng chưa có email người nhận.");
      }

      const html = buildOrderConfirmHtml({
        to: recipient,
        orderCode: order.orderCode,
        customerName: order.customerName,
        totalAmount: Number(order.totalAmount),
        paymentMethod: order.paymentMethod,
        shippingAddress: order.shippingAddress,
        items: order.items.map((i) => ({
          name: i.product.name,
          quantity: i.quantity,
          unitPrice: Number(i.unitPrice),
        })),
      });

      const result = await sendEmailWithFallback({
        to: recipient,
        subject: `[TechForge PC] Xác nhận đơn hàng ${order.orderCode}`,
        html,
      });

      return apiSuccess(result);
    }

    const html = buildRemarketingHtml({
      to: parsed.data.to,
      customerName: sanitizeText(parsed.data.customerName),
      segment: sanitizeText(parsed.data.segment),
      shareCode: parsed.data.shareCode,
      voucherCode: sanitizeText(parsed.data.voucherCode),
      discountText: sanitizeText(parsed.data.discountText),
    });

    const result = await sendEmailWithFallback({
      to: parsed.data.to,
      subject: `[TechForge PC] Ưu đãi riêng cho cấu hình ${parsed.data.segment} của bạn`,
      html,
    });

    return apiSuccess(result);
  } catch {
    return apiServerError("Không thể xử lý gửi email lúc này.");
  }
}
