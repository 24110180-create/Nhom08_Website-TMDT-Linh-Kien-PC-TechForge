import { z } from "zod";
import {
  apiConflict,
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { getAuthUser } from "@/lib/auth";
import { generateOrderCode, generateTxnRef } from "@/lib/format";
import prisma from "@/lib/prisma";
import { enforceCsrfOrigin, sanitizeText } from "@/lib/security";

const createOrderSchema = z.object({
  customerName: z.string().min(2, "Vui lòng nhập họ tên người nhận").max(100),
  customerPhone: z.string().min(8, "Số điện thoại không hợp lệ").max(20),
  customerEmail: z.string().email("Email không hợp lệ").optional().or(z.literal("")),
  shippingAddress: z.string().min(5, "Vui lòng nhập địa chỉ giao hàng").max(300),
  paymentMethod: z.enum(["VNPAY", "COD", "INSTALLMENT"]).default("VNPAY"),
  installmentMonths: z.number().int().min(3).max(24).nullable().optional(),
  shippingFee: z.number().min(0).max(2_000_000).default(0),
  utmSource: z.string().max(60).nullable().optional(),
  utmCampaign: z.string().max(80).nullable().optional(),
  buildId: z.string().nullable().optional(),
  note: z.string().max(500).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .min(1, "Giỏ hàng trống."),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const orderCode = searchParams.get("orderCode")?.trim();
    if (!orderCode) {
      return apiValidationError("Thiếu mã đơn hàng.");
    }

    const order = await prisma.order.findUnique({
      where: { orderCode },
      include: {
        items: { include: { product: true } },
        payments: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!order) {
      return apiNotFound("Không tìm thấy đơn hàng.");
    }

    return apiSuccess({
      order: {
        id: order.id,
        orderCode: order.orderCode,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        customerEmail: order.customerEmail,
        shippingAddress: order.shippingAddress,
        status: order.status,
        paymentMethod: order.paymentMethod,
        installmentMonths: order.installmentMonths,
        totalAmount: Number(order.totalAmount),
        createdAt: order.createdAt,
        items: order.items.map((i) => ({
          id: i.id,
          name: i.product.name,
          sku: i.product.sku,
          quantity: i.quantity,
          unitPrice: Number(i.unitPrice),
        })),
        payments: order.payments.map((p) => ({
          txnRef: p.txnRef,
          status: p.status,
          checksumValid: p.checksumValid,
          vnpTransactionNo: p.vnpTransactionNo,
          amount: Number(p.amount),
          paidAt: p.paidAt,
        })),
      },
    });
  } catch (error) {
    console.error("[GET /api/orders]", error);
    return apiServerError();
  }
}

export async function POST(request: Request) {
  try {
    const csrfError = await enforceCsrfOrigin(request);
    if (csrfError) return csrfError;

    const body = await request.json().catch(() => null);
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message || "Thông tin đơn hàng không hợp lệ.",
      );
    }

    const cleanName = sanitizeText(parsed.data.customerName, 100);
    const cleanPhone = sanitizeText(parsed.data.customerPhone, 20);
    const cleanAddress = sanitizeText(parsed.data.shippingAddress, 300);
    const cleanNote = parsed.data.note ? sanitizeText(parsed.data.note, 500) : null;

    if (cleanName.length < 2 || cleanAddress.length < 5) {
      return apiValidationError("Họ tên hoặc địa chỉ chứa ký tự không hợp lệ.");
    }

    const productIds = parsed.data.items.map((i) => i.productId);
    const dbProducts = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
    });
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    for (const reqItem of parsed.data.items) {
      const prod = productMap.get(reqItem.productId);
      if (!prod) {
        return apiValidationError("Có sản phẩm không tồn tại hoặc ngừng kinh doanh.");
      }
      if (prod.stockQty < reqItem.quantity) {
        return apiConflict(
          `Sản phẩm "${prod.name}" chỉ còn ${prod.stockQty} sản phẩm trong kho.`,
        );
      }
    }

    const subtotal = parsed.data.items.reduce((sum, reqItem) => {
      const prod = productMap.get(reqItem.productId)!;
      return sum + Number(prod.salePrice) * reqItem.quantity;
    }, 0);

    const shippingFee = Math.round(parsed.data.shippingFee);
    const totalAmount = subtotal + shippingFee;
    const orderCode = generateOrderCode();
    const txnRef = generateTxnRef();
    const user = getAuthUser(request);

    const result = await prisma.$transaction(async (tx) => {
      for (const reqItem of parsed.data.items) {
        await tx.product.update({
          where: { id: reqItem.productId },
          data: { stockQty: { decrement: reqItem.quantity } },
        });
      }

      const order = await tx.order.create({
        data: {
          orderCode,
          userId: user?.sub ?? null,
          buildId: parsed.data.buildId ?? null,
          customerName: cleanName,
          customerPhone: cleanPhone,
          customerEmail: parsed.data.customerEmail?.trim() || null,
          shippingAddress: cleanAddress,
          status: parsed.data.paymentMethod === "COD" ? "CONFIRMED" : "PENDING",
          paymentMethod: parsed.data.paymentMethod,
          installmentMonths:
            parsed.data.paymentMethod === "INSTALLMENT"
              ? parsed.data.installmentMonths ?? 6
              : null,
          totalAmount,
          utmSource: parsed.data.utmSource
            ? sanitizeText(parsed.data.utmSource, 60)
            : "direct",
          utmCampaign: parsed.data.utmCampaign
            ? sanitizeText(parsed.data.utmCampaign, 80)
            : null,
          note: cleanNote,
          items: {
            create: parsed.data.items.map((reqItem) => {
              const prod = productMap.get(reqItem.productId)!;
              return {
                productId: prod.id,
                quantity: reqItem.quantity,
                unitPrice: Number(prod.salePrice),
                unitCost: Number(prod.costPrice),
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
        include: { payments: true },
      });

      return order;
    });

    return apiSuccess(
      {
        order: {
          id: result.id,
          orderCode: result.orderCode,
          totalAmount: Number(result.totalAmount),
          status: result.status,
          paymentMethod: result.paymentMethod,
        },
        payment: {
          txnRef: result.payments[0]?.txnRef ?? txnRef,
          amount: totalAmount,
          status: result.payments[0]?.status ?? "PENDING",
        },
      },
      201,
    );
  } catch (error) {
    console.error("[POST /api/orders]", error);
    return apiServerError();
  }
}
