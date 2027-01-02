import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiUnauthorized,
  apiValidationError,
} from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { getSessionUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { generateDocCode, sanitizeText, verifySameOrigin } from "@/lib/security";

const createReturnSchema = z.object({
  orderId: z.string().min(1),
  orderItemId: z.string().min(1),
  type: z.enum(["RETURN_REFUND", "EXCHANGE"]),
  reason: z.enum([
    "DEFECTIVE",
    "WRONG_ITEM",
    "DAMAGED_SHIPPING",
    "NOT_COMPATIBLE",
    "CHANGE_OF_MIND",
  ]),
  quantity: z.number().int().min(1).max(20),
  customerNote: z.string().trim().max(800).optional(),
});

export async function GET(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return apiUnauthorized("Vui lòng đăng nhập để xem yêu cầu đổi/trả.");

  try {
    const rows = await prisma.returnRequest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        order: { select: { orderCode: true, createdAt: true } },
        orderItem: {
          include: {
            product: {
              select: {
                name: true,
                slug: true,
                sku: true,
                imageUrl: true,
                category: { select: { code: true } },
              },
            },
          },
        },
      },
      take: 50,
    });

    return apiSuccess({
      items: rows.map((r) => ({
        id: r.id,
        rmaCode: r.rmaCode,
        orderId: r.orderId,
        orderItemId: r.orderItemId,
        orderCode: r.order.orderCode,
        type: r.type,
        reason: r.reason,
        quantity: r.quantity,
        refundAmount: Number(r.refundAmount),
        customerNote: r.customerNote,
        status: r.status,
        staffNote: r.staffNote,
        restocked: r.restocked,
        resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
        product: {
          name: r.orderItem.product.name,
          slug: r.orderItem.product.slug,
          sku: r.orderItem.product.sku,
          imageUrl: r.orderItem.product.imageUrl,
          categoryCode: r.orderItem.product.category.code,
        },
      })),
    });
  } catch {
    return apiServerError("Không thể tải danh sách yêu cầu đổi/trả.");
  }
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return apiValidationError("Origin không hợp lệ.", undefined, 403);
  }
  const user = await getSessionUser(request);
  if (!user) return apiUnauthorized("Vui lòng đăng nhập để gửi yêu cầu đổi/trả.");

  try {
    const body = await request.json().catch(() => null);
    const parsed = createReturnSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message ?? "Dữ liệu yêu cầu đổi/trả không hợp lệ.",
        parsed.error.issues,
        400,
      );
    }

    const { orderId, orderItemId, type, reason, quantity, customerNote } = parsed.data;

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: user.id },
      include: {
        items: {
          where: { id: orderItemId },
          include: { product: { select: { sku: true, name: true } } },
        },
      },
    });

    if (!order || order.items.length === 0) {
      return apiNotFound("Không tìm thấy sản phẩm trong đơn hàng của bạn.");
    }

    if (order.status !== "COMPLETED") {
      return apiValidationError(
        "Chỉ hỗ trợ gửi yêu cầu Đổi / Trả đối với đơn hàng đã Hoàn thành.",
        undefined,
        400,
      );
    }

    const item = order.items[0];
    if (quantity > item.quantity) {
      return apiValidationError(
        `Số lượng yêu cầu (${quantity}) vượt quá số lượng đã mua (${item.quantity}).`,
        undefined,
        400,
      );
    }

    const existingActive = await prisma.returnRequest.findFirst({
      where: {
        orderItemId: item.id,
        status: { in: ["PENDING", "INSPECTING", "APPROVED"] },
      },
      select: { rmaCode: true },
    });

    if (existingActive) {
      return apiValidationError(
        `Sản phẩm này đã có yêu cầu đang xử lý (${existingActive.rmaCode}).`,
        undefined,
        409,
      );
    }

    const rmaCode = generateDocCode("RMA");
    const refundAmount =
      type === "RETURN_REFUND" ? Number(item.unitPrice) * quantity : 0;

    const created = await prisma.returnRequest.create({
      data: {
        rmaCode,
        orderId: order.id,
        orderItemId: item.id,
        userId: user.id,
        type,
        reason,
        quantity,
        refundAmount,
        customerNote: customerNote ? sanitizeText(customerNote) : null,
        status: "PENDING",
      },
    });

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: "RMA_REQUEST_CREATED",
      targetResource: rmaCode,
      request,
      status: "SUCCESS",
      details: `Tạo yêu cầu ${type} cho đơn ${order.orderCode} · SKU ${item.product.sku} (SL: ${quantity})`,
    });

    return apiSuccess(
      {
        id: created.id,
        rmaCode: created.rmaCode,
        status: created.status,
        refundAmount: Number(created.refundAmount),
      },
      201,
    );
  } catch {
    return apiServerError("Không thể gửi yêu cầu đổi/trả lúc này.");
  }
}
