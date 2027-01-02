import type { NextRequest } from "next/server";
import {
  apiNotFound,
  apiRateLimited,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { maskCustomerName } from "@/lib/order-status";
import prisma from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { estimateDeliveryEta, getClientIp } from "@/lib/security";

/**
 * Endpoint tra cứu đơn hàng công khai theo mã TFO-...
 * ĐÃ ÁP DỤNG rate-limit và ẨN/CHE toàn bộ thông tin PII nhạy cảm (email, SĐT, địa chỉ số nhà).
 */
export async function GET(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(`track-order:${ip}`, 25, 60);
    if (!rl.allowed) {
      return apiRateLimited("Bạn tra cứu quá nhanh. Vui lòng thử lại sau 1 phút.");
    }

    const code = request.nextUrl.searchParams.get("code")?.trim().toUpperCase() ?? "";
    if (!code || code.length < 4 || code.length > 40) {
      return apiValidationError("Vui lòng nhập mã đơn hàng hợp lệ (ví dụ: TFO-...).", undefined, 400);
    }

    const order = await prisma.order.findUnique({
      where: { orderCode: code },
      include: {
        user: { select: { fullName: true } },
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
        items: {
          include: {
            product: { select: { sku: true, name: true, imageUrl: true } },
          },
        },
      },
    });

    if (!order) {
      return apiNotFound(`Không tìm thấy đơn hàng với mã "${code}".`);
    }

    const invoiceDoc = await prisma.digitalDocument.findFirst({
      where: { docType: "ORDER_INVOICE", referenceId: order.id },
      orderBy: { createdAt: "desc" },
      select: { docCode: true },
    });

    return apiSuccess({
      orderCode: order.orderCode,
      status: order.status,
      // Che tên khách — KHÔNG trả email, KHÔNG trả SĐT, KHÔNG trả số nhà
      recipientMasked: maskCustomerName(order.user.fullName),
      province: order.province,
      // Làm tròn tọa độ (~1 km) để vẽ lộ trình giao hàng mà vẫn ẩn vị trí nhà chi tiết
      destinationLat: Math.round(order.lat * 100) / 100,
      destinationLng: Math.round(order.lng * 100) / 100,
      distanceKm: Number(order.distanceKm),
      etaText: estimateDeliveryEta(Number(order.distanceKm)),
      shippingFee: Number(order.shippingFee),
      subtotal: Number(order.subtotal),
      discountAmount: Number(order.discountAmount),
      totalAmount: Number(order.totalAmount),
      paymentMethod: order.payments[0]?.paymentMethod ?? null,
      paymentStatus: order.payments[0]?.paymentStatus ?? null,
      paidAt: order.payments[0]?.paidAt?.toISOString() ?? null,
      invoiceDocCode: invoiceDoc?.docCode ?? null,
      itemCount: order.items.reduce((sum, it) => sum + it.quantity, 0),
      items: order.items.map((it) => ({
        sku: it.product.sku,
        name: it.product.name,
        imageUrl: it.product.imageUrl,
        quantity: it.quantity,
      })),
      createdAt: order.createdAt.toISOString(),
    });
  } catch {
    return apiServerError("Không thể tra cứu đơn hàng lúc này.");
  }
}
