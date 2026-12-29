import type { NextRequest } from "next/server";
import { apiNotFound, apiServerError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { user, response } = await requireRole(
    request,
    ["STAFF", "ADMIN"],
    "/api/admin/operations/orders/[id]",
  );
  if (response) return response;

  try {
    const { id } = await context.params;
    const isAdmin = user.role === "ADMIN";

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id }, { orderCode: id.toUpperCase() }],
      },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true } },
        voucher: { select: { code: true, discountType: true, discountValue: true } },
        pcBuild: { select: { id: true, name: true, shareCode: true, segment: true } },
        payments: { orderBy: { createdAt: "desc" } },
        items: {
          include: {
            product: {
              select: {
                id: true,
                sku: true,
                name: true,
                slug: true,
                brand: true,
                imageUrl: true,
                category: { select: { code: true, name: true } },
              },
            },
          },
        },
      },
    });

    if (!order) return apiNotFound("Không tìm thấy đơn hàng.");

    const invoiceDoc = await prisma.digitalDocument.findFirst({
      where: { docType: "ORDER_INVOICE", referenceId: order.id },
      orderBy: { createdAt: "desc" },
      select: { docCode: true, createdAt: true },
    });

    let staffAttribution: Array<{
      id: string;
      action: string;
      role: string | null;
      actorName: string;
      actorEmail: string | null;
      details: string | null;
      status: string;
      createdAt: string;
    }> = [];
    let grossProfit = 0;

    if (isAdmin) {
      grossProfit = order.items.reduce(
        (sum, it) =>
          sum + (Number(it.unitPrice) - Number(it.costPriceSnapshot)) * it.quantity,
        0,
      );

      const logs = await prisma.auditLog.findMany({
        where: {
          OR: [
            { targetResource: { contains: order.id } },
            { details: { contains: order.orderCode } },
          ],
        },
        include: {
          user: { select: { fullName: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      });

      staffAttribution = logs.map((l) => ({
        id: l.id,
        action: l.action,
        role: l.role,
        actorName: l.user?.fullName ?? "Hệ thống",
        actorEmail: l.user?.email ?? null,
        details: l.details,
        status: l.status,
        createdAt: l.createdAt.toISOString(),
      }));
    }

    return apiSuccess({
      role: user.role,
      order: {
        id: order.id,
        orderCode: order.orderCode,
        status: order.status,
        subtotal: Number(order.subtotal),
        discountAmount: Number(order.discountAmount),
        shippingFee: Number(order.shippingFee),
        totalAmount: Number(order.totalAmount),
        shippingAddress: order.shippingAddress,
        province: order.province,
        distanceKm: Number(order.distanceKm),
        utmSource: order.utmSource,
        utmMedium: order.utmMedium,
        utmCampaign: order.utmCampaign,
        createdAt: order.createdAt.toISOString(),
        customer: {
          fullName: order.user.fullName,
          email: order.user.email,
          phone: order.user.phone,
        },
        voucher: order.voucher
          ? {
              code: order.voucher.code,
              discountType: order.voucher.discountType,
              discountValue: Number(order.voucher.discountValue),
            }
          : null,
        pcBuild: order.pcBuild,
        invoiceDoc: invoiceDoc
          ? { docCode: invoiceDoc.docCode, createdAt: invoiceDoc.createdAt.toISOString() }
          : null,
        payments: order.payments.map((p) => ({
          id: p.id,
          paymentMethod: p.paymentMethod,
          paymentStatus: p.paymentStatus,
          amount: Number(p.amount),
          transactionRef: p.transactionRef,
          installmentMonths: p.installmentMonths,
          monthlyPayment: p.monthlyPayment ? Number(p.monthlyPayment) : null,
          paidAt: p.paidAt?.toISOString() ?? null,
          createdAt: p.createdAt.toISOString(),
        })),
        items: order.items.map((it) => ({
          id: it.id,
          productId: it.productId,
          sku: it.product.sku,
          name: it.product.name,
          slug: it.product.slug,
          brand: it.product.brand,
          imageUrl: it.product.imageUrl,
          categoryCode: it.product.category.code,
          quantity: it.quantity,
          unitPrice: Number(it.unitPrice),
          // Strip tuyệt đối costPriceSnapshot đối với STAFF
          ...(isAdmin ? { costPriceSnapshot: Number(it.costPriceSnapshot) } : {}),
        })),
        ...(isAdmin ? { grossProfit, staffAttribution } : {}),
      },
    });
  } catch {
    return apiServerError("Không thể tải chi tiết đơn hàng.");
  }
}
