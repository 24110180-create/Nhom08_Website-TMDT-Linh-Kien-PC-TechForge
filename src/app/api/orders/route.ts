import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiConflict,
  apiServerError,
  apiSuccess,
  apiUnauthorized,
  apiValidationError,
} from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { getSessionUser } from "@/lib/auth";
import { buildOrderConfirmHtml, sendAndLogEmail } from "@/lib/email";
import prisma from "@/lib/prisma";
import {
  calculateHaversineKm,
  calculateInstallmentPlan,
  calculateShippingFee,
  formatVnd,
  generateOrderCode,
  generateTxnRef,
  getClientIp,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/security";

const createOrderSchema = z.object({
  shippingAddress: z.string().trim().min(5, "Vui lòng nhập địa chỉ giao hàng đầy đủ.").max(400),
  province: z.string().trim().min(2).max(120),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  paymentMethod: z.enum(["VNPAY", "INSTALLMENT", "COD"]),
  installmentMonths: z.union([z.literal(3), z.literal(6), z.literal(9), z.literal(12)]).optional(),
  voucherCode: z.string().trim().max(50).optional().nullable(),
  pcBuildId: z.string().optional().nullable(),
  /** false = Mua ngay trực tiếp (giữ nguyên toàn bộ giỏ hàng); true/undefined = xóa đúng các productId đã đặt khỏi giỏ */
  removeFromCart: z.boolean().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .optional(),
});

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser(request);
    if (!user) return apiUnauthorized();

    const orders = await prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, name: true, slug: true, sku: true, imageUrl: true },
            },
          },
        },
        payments: { orderBy: { createdAt: "desc" } },
        reviews: { select: { productId: true } },
        voucher: { select: { code: true } },
      },
    });

    return apiSuccess({
      orders: orders.map((o) => ({
        id: o.id,
        orderCode: o.orderCode,
        status: o.status,
        subtotal: Number(o.subtotal),
        discountAmount: Number(o.discountAmount),
        shippingFee: Number(o.shippingFee),
        totalAmount: Number(o.totalAmount),
        voucherCode: o.voucher?.code ?? null,
        shippingAddress: o.shippingAddress,
        province: o.province,
        distanceKm: Number(o.distanceKm),
        utmSource: o.utmSource,
        createdAt: o.createdAt.toISOString(),
        items: o.items.map((it) => ({
          id: it.id,
          productId: it.productId,
          quantity: it.quantity,
          unitPrice: Number(it.unitPrice),
          product: it.product,
          reviewed: o.reviews.some((r) => r.productId === it.productId),
        })),
        payment: o.payments[0]
          ? {
              id: o.payments[0].id,
              paymentMethod: o.payments[0].paymentMethod,
              paymentStatus: o.payments[0].paymentStatus,
              amount: Number(o.payments[0].amount),
              transactionRef: o.payments[0].transactionRef,
              installmentMonths: o.payments[0].installmentMonths,
              monthlyPayment: o.payments[0].monthlyPayment
                ? Number(o.payments[0].monthlyPayment)
                : null,
              paidAt: o.payments[0].paidAt?.toISOString() ?? null,
            }
          : null,
      })),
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

    const user = await getSessionUser(request);
    if (!user) return apiUnauthorized("Vui lòng đăng nhập để đặt hàng.");

    const body = await request.json().catch(() => null);
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Thông tin đặt hàng không hợp lệ.", parsed.error.issues, 400);
    }

    const now = new Date();
    const utmSource =
      request.cookies.get("tf_utm_source")?.value?.trim().toLowerCase() || "direct";
    const utmMedium =
      request.cookies.get("tf_utm_medium")?.value?.trim().toLowerCase() || null;
    const utmCampaign =
      request.cookies.get("tf_utm_campaign")?.value?.trim().toLowerCase() || null;
    const sessionId = request.cookies.get("tf_session_id")?.value || `ord_${user.id.slice(-8)}`;
    const ip = getClientIp(request);

    const txResult = await prisma.$transaction(async (tx) => {
      // Lấy sản phẩm từ body hoặc giỏ hàng DB
      let requestedItems = parsed.data.items ?? [];
      const userCart = await tx.cart.findUnique({
        where: { userId: user.id },
        include: { items: true },
      });

      if (requestedItems.length === 0 && userCart?.items.length) {
        requestedItems = userCart.items.map((it) => ({
          productId: it.productId,
          quantity: it.quantity,
        }));
      }

      if (requestedItems.length === 0) {
        throw new Error("EMPTY_CART");
      }

      const ids = Array.from(new Set(requestedItems.map((i) => i.productId)));
      const dbProducts = await tx.product.findMany({
        where: { id: { in: ids }, isActive: true },
        include: { flashSaleItems: { include: { flashSale: true } } },
      });
      const byId = new Map(dbProducts.map((p) => [p.id, p]));

      let subtotal = 0;
      const lineItems: Array<{
        productId: string;
        quantity: number;
        unitPrice: number;
        costPriceSnapshot: number;
        flashSaleItemId?: string;
      }> = [];

      for (const reqItem of requestedItems) {
        const p = byId.get(reqItem.productId);
        if (!p) throw new Error(`PRODUCT_NOT_FOUND:${reqItem.productId}`);
        if (p.stock < reqItem.quantity) {
          throw new Error(`OUT_OF_STOCK:${p.name}`);
        }

        const activeFs = p.flashSaleItems.find(
          (f) =>
            f.flashSale.isActive &&
            f.flashSale.startAt <= now &&
            f.flashSale.endAt >= now &&
            f.soldCount + reqItem.quantity <= f.stockLimit,
        );

        const unitPrice = activeFs ? Number(activeFs.salePrice) : Number(p.price);
        subtotal += unitPrice * reqItem.quantity;

        // Trừ tồn kho an toàn (conditional update chống race condition)
        const updatedStock = await tx.product.updateMany({
          where: { id: p.id, stock: { gte: reqItem.quantity } },
          data: { stock: { decrement: reqItem.quantity } },
        });
        if (updatedStock.count === 0) {
          throw new Error(`OUT_OF_STOCK:${p.name}`);
        }

        if (activeFs) {
          const fsUpdate = await tx.flashSaleItem.updateMany({
            where: {
              id: activeFs.id,
              soldCount: { lte: activeFs.stockLimit - reqItem.quantity },
            },
            data: { soldCount: { increment: reqItem.quantity } },
          });
          if (fsUpdate.count === 0) {
            throw new Error(`FLASH_SOLD_OUT:${p.name}`);
          }
        }

        lineItems.push({
          productId: p.id,
          quantity: reqItem.quantity,
          unitPrice,
          costPriceSnapshot: Number(p.costPrice),
          flashSaleItemId: activeFs?.id,
        });
      }

      // Kiểm tra & trừ lượt Voucher trong cùng transaction
      let voucherId: string | null = null;
      let discountAmount = 0;
      if (parsed.data.voucherCode) {
        const code = parsed.data.voucherCode.toUpperCase();
        const v = await tx.voucher.findUnique({ where: { code } });
        if (
          v &&
          v.isActive &&
          v.startAt <= now &&
          v.endAt >= now &&
          subtotal >= Number(v.minOrderAmount)
        ) {
          const dec = await tx.voucher.updateMany({
            where: { id: v.id, usedCount: { lt: v.usageLimit } },
            data: { usedCount: { increment: 1 } },
          });
          if (dec.count === 0) {
            throw new Error("VOUCHER_EXHAUSTED");
          }
          voucherId = v.id;
          discountAmount =
            v.discountType === "PERCENT"
              ? Math.round((subtotal * Number(v.discountValue)) / 100)
              : Math.round(Number(v.discountValue));
          if (v.maxDiscount) {
            discountAmount = Math.min(discountAmount, Number(v.maxDiscount));
          }
          discountAmount = Math.min(discountAmount, subtotal);
        }
      }

      const distanceKm = calculateHaversineKm(parsed.data.lat, parsed.data.lng);
      const shippingFee = calculateShippingFee(distanceKm, subtotal - discountAmount);
      const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

      const orderCode = generateOrderCode();
      const txnRef = generateTxnRef();
      const installmentPlan =
        parsed.data.paymentMethod === "INSTALLMENT"
          ? calculateInstallmentPlan(totalAmount, parsed.data.installmentMonths ?? 6)
          : null;

      const order = await tx.order.create({
        data: {
          orderCode,
          userId: user.id,
          status: parsed.data.paymentMethod === "INSTALLMENT" ? "CONFIRMED" : "PENDING",
          subtotal,
          discountAmount,
          shippingFee,
          totalAmount,
          voucherId,
          pcBuildId: parsed.data.pcBuildId ?? null,
          shippingAddress: sanitizeText(parsed.data.shippingAddress),
          province: sanitizeText(parsed.data.province),
          lat: parsed.data.lat,
          lng: parsed.data.lng,
          distanceKm,
          utmSource,
          utmMedium,
          utmCampaign,
          items: {
            create: lineItems.map((li) => ({
              productId: li.productId,
              quantity: li.quantity,
              unitPrice: li.unitPrice,
              costPriceSnapshot: li.costPriceSnapshot,
            })),
          },
          payments: {
            create: {
              paymentMethod: parsed.data.paymentMethod,
              amount: installmentPlan ? installmentPlan.totalWithInterest : totalAmount,
              transactionRef: txnRef,
              installmentMonths: installmentPlan?.months ?? null,
              monthlyPayment: installmentPlan?.monthlyPayment ?? null,
              paymentStatus: parsed.data.paymentMethod === "INSTALLMENT" ? "PAID" : "PENDING",
              paidAt: parsed.data.paymentMethod === "INSTALLMENT" ? now : null,
            },
          },
        },
        include: { payments: true },
      });

      // CHỈ xóa đúng các sản phẩm thực sự được đặt từ giỏ hàng (giữ nguyên các món chưa chọn!)
      if (userCart && parsed.data.removeFromCart !== false) {
        const orderedIds = lineItems.map((li) => li.productId);
        if (orderedIds.length > 0) {
          await tx.cartItem.deleteMany({
            where: {
              cartId: userCart.id,
              productId: { in: orderedIds },
            },
          });
        }
      }

      // Ghi event purchase vào funnel tracking
      await tx.eventLog.create({
        data: {
          sessionId,
          userId: user.id,
          eventType: "purchase",
          utmSource,
          utmMedium,
          utmCampaign,
          deviceType: /Mobile|Android|iPhone|iPad/i.test(request.headers.get("user-agent") ?? "")
            ? "Mobile"
            : "Desktop",
          ipAddress: ip,
        },
      });

      return order;
    });

    // Gửi email xác nhận (hoặc ghi log MOCKED vào email_logs)
    void sendAndLogEmail({
      userId: user.id,
      toEmail: user.email,
      emailType: "ORDER_CONFIRM",
      subject: `[TechForge PC] Xác nhận đơn hàng #${txResult.orderCode}`,
      html: buildOrderConfirmHtml({
        fullName: user.fullName,
        orderCode: txResult.orderCode,
        totalFormatted: formatVnd(Number(txResult.totalAmount)),
        paymentMethod: parsed.data.paymentMethod,
        shippingAddress: `${txResult.shippingAddress}, ${txResult.province}`,
      }),
    }).catch(() => undefined);

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: "ORDER_CREATED",
      targetResource: `/api/orders`,
      request,
      status: "SUCCESS",
      details: `Tạo đơn ${txResult.orderCode} (${parsed.data.paymentMethod}) — ${formatVnd(Number(txResult.totalAmount))}`,
    });

    return apiSuccess(
      {
        order: {
          id: txResult.id,
          orderCode: txResult.orderCode,
          status: txResult.status,
          subtotal: Number(txResult.subtotal),
          discountAmount: Number(txResult.discountAmount),
          shippingFee: Number(txResult.shippingFee),
          totalAmount: Number(txResult.totalAmount),
          distanceKm: Number(txResult.distanceKm),
          payment: txResult.payments[0]
            ? {
                id: txResult.payments[0].id,
                paymentMethod: txResult.payments[0].paymentMethod,
                paymentStatus: txResult.payments[0].paymentStatus,
                transactionRef: txResult.payments[0].transactionRef,
                installmentMonths: txResult.payments[0].installmentMonths,
                monthlyPayment: txResult.payments[0].monthlyPayment
                  ? Number(txResult.payments[0].monthlyPayment)
                  : null,
              }
            : null,
        },
      },
      201,
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "EMPTY_CART") {
      return apiValidationError("Giỏ hàng đang trống.", undefined, 400);
    }
    if (msg.startsWith("OUT_OF_STOCK:")) {
      return apiConflict(`Sản phẩm không đủ tồn kho: ${msg.split(":")[1]}`);
    }
    if (msg.startsWith("FLASH_SOLD_OUT:")) {
      return apiConflict(`Suất Flash Sale đã hết cho: ${msg.split(":")[1]}`);
    }
    if (msg === "VOUCHER_EXHAUSTED") {
      return apiConflict("Mã Voucher vừa hết lượt sử dụng.");
    }
    return apiServerError("Không thể tạo đơn hàng lúc này.");
  }
}
