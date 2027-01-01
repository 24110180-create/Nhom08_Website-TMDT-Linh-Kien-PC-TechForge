import type { NextRequest } from "next/server";
import { z } from "zod";
import { OrderStatus, PaymentMethod, Prisma } from "@/generated/prisma/client";
import {
  apiConflict,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { getCurrentUser, requireAuth } from "@/lib/auth";
import { UTM_SOURCES } from "@/lib/contracts";
import prisma from "@/lib/prisma";
import {
  calculateHaversineKm,
  calculateShippingFee,
  generateOrderCode,
  generateVnpayTxnRef,
  sanitizeNullableText,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/security";
import { recordSecurityEvent } from "@/lib/security-log";

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, "Vui lòng nhập họ tên người nhận.").max(120),
  customerPhone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{8,20}$/, "Số điện thoại không hợp lệ."),
  customerEmail: z.string().trim().email().optional().nullable(),
  shippingAddress: z.string().trim().min(5, "Vui lòng nhập địa chỉ giao hàng.").max(400),
  shippingLat: z.number().min(-90).max(90).optional(),
  shippingLng: z.number().min(-180).max(180).optional(),
  paymentMethod: z.nativeEnum(PaymentMethod).default(PaymentMethod.VNPAY),
  installmentMonths: z.union([z.literal(3), z.literal(6), z.literal(9), z.literal(12)]).optional(),
  buildId: z.string().optional().nullable(),
  utmSource: z.string().max(64).optional().nullable(),
  utmCampaign: z.string().max(120).optional().nullable(),
  note: z.string().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .min(1, "Đơn hàng phải có ít nhất 1 sản phẩm."),
});

function serializeOrder(
  order: Prisma.OrderGetPayload<{
    include: {
      items: {
        include: {
          product: {
            select: { id: true; sku: true; name: true; slug: true; imageUrl: true };
          };
        };
      };
      payments: true;
    };
  }>,
  includeCost: boolean,
) {
  return {
    id: order.id,
    orderCode: order.orderCode,
    userId: order.userId,
    buildId: order.buildId,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
    shippingAddress: order.shippingAddress,
    status: order.status,
    paymentMethod: order.paymentMethod,
    installmentMonths: order.installmentMonths,
    totalAmount: Number(order.totalAmount),
    utmSource: order.utmSource,
    utmCampaign: order.utmCampaign,
    note: order.note,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      ...(includeCost ? { unitCost: Number(item.unitCost) } : {}),
      product: item.product,
    })),
    payments: order.payments.map((pay) => ({
      id: pay.id,
      txnRef: pay.txnRef,
      vnpTransactionNo: pay.vnpTransactionNo,
      amount: Number(pay.amount),
      bankCode: pay.bankCode,
      responseCode: pay.responseCode,
      status: pay.status,
      checksumValid: pay.checksumValid,
      paidAt: pay.paidAt?.toISOString() ?? null,
    })),
  };
}

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth(request);
    if (auth.response) return auth.response;

    const user = auth.user;
    const isStaffOrAdmin = user.role === "STAFF" || user.role === "ADMIN";
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status")?.trim().toUpperCase();
    const search = searchParams.get("search")?.trim();
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 20)));

    const where: Prisma.OrderWhereInput = {
      ...(isStaffOrAdmin ? {} : { userId: user.id }),
      ...(statusParam && Object.values(OrderStatus).includes(statusParam as OrderStatus)
        ? { status: statusParam as OrderStatus }
        : {}),
      ...(search
        ? {
            OR: [
              { orderCode: { contains: search } },
              { customerName: { contains: search } },
              { customerPhone: { contains: search } },
            ],
          }
        : {}),
    };

    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: {
          items: {
            include: {
              product: {
                select: { id: true, sku: true, name: true, slug: true, imageUrl: true },
              },
            },
          },
          payments: true,
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return apiSuccess({
      items: orders.map((o) => serializeOrder(o, isStaffOrAdmin)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch {
    return apiServerError("Không thể tải danh sách đơn hàng.");
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOrigin(request)) {
      return apiValidationError("Origin không hợp lệ.", undefined, 403);
    }

    const body = await request.json().catch(() => null);
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      await recordSecurityEvent({
        eventType: "VALIDATION_ERROR",
        severity: "LOW",
        request,
        details: { endpoint: "/api/orders", issues: parsed.error.issues },
      });
      return apiValidationError("Thông tin đặt hàng không hợp lệ.", parsed.error.issues, 400);
    }

    const data = parsed.data;
    const user = await getCurrentUser(request);

    // Gộp các productId trùng nhau
    const qtyMap = new Map<string, number>();
    for (const item of data.items) {
      qtyMap.set(item.productId, (qtyMap.get(item.productId) ?? 0) + item.quantity);
    }
    const requestedItems = Array.from(qtyMap.entries()).map(([productId, quantity]) => ({
      productId,
      quantity,
    }));

    const utmSource =
      data.utmSource && UTM_SOURCES.includes(data.utmSource as (typeof UTM_SOURCES)[number])
        ? data.utmSource
        : sanitizeNullableText(data.utmSource) || "direct";

    const result = await prisma.$transaction(async (tx) => {
      const dbProducts = await tx.product.findMany({
        where: { id: { in: requestedItems.map((i) => i.productId) }, isActive: true },
      });

      if (dbProducts.length !== requestedItems.length) {
        throw new Error("PRODUCT_NOT_FOUND");
      }

      const productMap = new Map(dbProducts.map((p) => [p.id, p]));
      let subtotalVnd = 0;

      // Trừ tồn kho nguyên tử từng sản phẩm để chống âm kho khi nhiều đơn đặt cùng lúc
      for (const reqItem of requestedItems) {
        const prod = productMap.get(reqItem.productId)!;
        const decremented = await tx.product.updateMany({
          where: {
            id: prod.id,
            isActive: true,
            stockQty: { gte: reqItem.quantity },
          },
          data: {
            stockQty: { decrement: reqItem.quantity },
          },
        });

        if (decremented.count === 0) {
          throw new Error(`OUT_OF_STOCK:${prod.name}`);
        }

        subtotalVnd += Number(prod.salePrice) * reqItem.quantity;
      }

      let validBuildId: string | null = null;
      if (data.buildId) {
        const foundBuild = await tx.pcBuild.findUnique({
          where: { id: data.buildId },
          select: { id: true },
        });
        if (foundBuild) validBuildId = foundBuild.id;
      }

      const distanceKm =
        data.shippingLat !== undefined && data.shippingLng !== undefined
          ? calculateHaversineKm(data.shippingLat, data.shippingLng)
          : 5;
      const shippingFee = calculateShippingFee(distanceKm, subtotalVnd);
      const totalAmount = subtotalVnd + shippingFee;

      const orderCode = generateOrderCode();
      const txnRef = generateVnpayTxnRef();
      const installmentMonths =
        data.paymentMethod === PaymentMethod.INSTALLMENT
          ? data.installmentMonths ?? 6
          : null;

      const createdOrder = await tx.order.create({
        data: {
          orderCode,
          userId: user?.id ?? null,
          buildId: validBuildId,
          customerName: sanitizeText(data.customerName),
          customerPhone: sanitizeText(data.customerPhone),
          customerEmail: sanitizeNullableText(data.customerEmail?.toLowerCase()),
          shippingAddress: sanitizeText(data.shippingAddress),
          status: OrderStatus.PENDING,
          paymentMethod: data.paymentMethod,
          installmentMonths,
          totalAmount,
          utmSource,
          utmCampaign: sanitizeNullableText(data.utmCampaign),
          note: sanitizeNullableText(data.note),
          items: {
            create: requestedItems.map((reqItem) => {
              const prod = productMap.get(reqItem.productId)!;
              return {
                productId: prod.id,
                quantity: reqItem.quantity,
                unitPrice: prod.salePrice,
                unitCost: prod.costPrice,
              };
            }),
          },
          payments: {
            create: {
              txnRef,
              amount: totalAmount,
              status: "PENDING",
              checksumValid: false,
            },
          },
        },
        include: {
          items: {
            include: {
              product: {
                select: { id: true, sku: true, name: true, slug: true, imageUrl: true },
              },
            },
          },
          payments: true,
        },
      });

      return { createdOrder, shippingFee, subtotalVnd, distanceKm };
    });

    return apiSuccess(
      {
        order: serializeOrder(result.createdOrder, false),
        shippingSummary: {
          subtotalVnd: result.subtotalVnd,
          distanceKm: result.distanceKm,
          shippingFee: result.shippingFee,
        },
      },
      201,
    );
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "PRODUCT_NOT_FOUND") {
        return apiValidationError("Một hoặc nhiều sản phẩm không tồn tại hoặc đã ngừng bán.");
      }
      if (err.message.startsWith("OUT_OF_STOCK:")) {
        const name = err.message.slice("OUT_OF_STOCK:".length);
        return apiConflict(`Sản phẩm "${name}" không đủ số lượng tồn kho.`);
      }
    }
    return apiServerError("Không thể tạo đơn hàng lúc này.");
  }
}
