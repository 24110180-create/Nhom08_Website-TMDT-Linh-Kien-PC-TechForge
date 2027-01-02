import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AccountPortal } from "@/components/account/account-portal";
import { getSessionUser } from "@/lib/auth";
import prisma from "@/lib/prisma";

async function AccountContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const tabRaw = typeof sp.tab === "string" ? sp.tab : "";
  const initialTab =
    tabRaw === "builds" || tabRaw === "vouchers" || tabRaw === "profile"
      ? tabRaw
      : "orders";
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account");

  const [dbUser, orders, completedAgg, builds, vouchers, reviewCount, invoices, returns] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: user.id },
        select: { createdAt: true },
      }),
      prisma.order.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        include: {
          voucher: { select: { code: true } },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  sku: true,
                  imageUrl: true,
                  stock: true,
                  isActive: true,
                  category: { select: { code: true } },
                },
              },
            },
          },
          payments: { orderBy: { createdAt: "desc" }, take: 1 },
        },
        take: 100,
      }),
      prisma.order.aggregate({
        where: { userId: user.id, status: "COMPLETED" },
        _sum: { totalAmount: true },
        _count: { _all: true },
      }),
      prisma.pcBuild.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  sku: true,
                  slug: true,
                  price: true,
                  stock: true,
                  isActive: true,
                  category: { select: { code: true } },
                },
              },
            },
            orderBy: { slotCode: "asc" },
          },
        },
        take: 30,
      }),
      prisma.voucher.findMany({
        where: { isActive: true, endAt: { gte: new Date() } },
        include: { category: { select: { name: true } } },
        orderBy: { discountValue: "desc" },
      }),
      prisma.review.count({
        where: { userId: user.id },
      }),
      prisma.digitalDocument.findMany({
        where: { userId: user.id, docType: "ORDER_INVOICE" },
        select: { docCode: true, referenceId: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.returnRequest.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        include: {
          order: { select: { orderCode: true } },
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
      }),
    ]);

  const invoiceByOrderId = new Map<string, string>();
  for (const doc of invoices) {
    if (!invoiceByOrderId.has(doc.referenceId)) {
      invoiceByOrderId.set(doc.referenceId, doc.docCode);
    }
  }

  return (
    <AccountPortal
      initialTab={initialTab}
      user={{
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone ?? null,
        role: user.role,
        createdAt: dbUser?.createdAt.toISOString() ?? new Date().toISOString(),
      }}
      stats={{
        totalSpent: Number(completedAgg._sum.totalAmount ?? 0),
        completedOrders: completedAgg._count._all,
        reviewCount,
      }}
      orders={orders.map((o) => ({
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
        createdAt: o.createdAt.toISOString(),
        paymentMethod: o.payments[0]?.paymentMethod ?? null,
        paymentStatus: o.payments[0]?.paymentStatus ?? null,
        installmentMonths: o.payments[0]?.installmentMonths ?? null,
        monthlyPayment: o.payments[0]?.monthlyPayment ? Number(o.payments[0].monthlyPayment) : null,
        invoiceDocCode: invoiceByOrderId.get(o.id) ?? null,
        items: o.items.map((it) => ({
          id: it.id,
          productId: it.product.id,
          quantity: it.quantity,
          unitPrice: Number(it.unitPrice),
          productName: it.product.name,
          productSlug: it.product.slug,
          productSku: it.product.sku,
          imageUrl: it.product.imageUrl,
          categoryCode: it.product.category.code,
          inStock: it.product.isActive && it.product.stock > 0,
        })),
      }))}
      builds={builds.map((b) => ({
        id: b.id,
        shareCode: b.shareCode,
        name: b.name,
        segment: b.segment,
        totalPrice: Number(b.totalPrice),
        totalTdp: b.totalTdp,
        isCompatible: b.isCompatible,
        createdAt: b.createdAt.toISOString(),
        itemCount: b.items.length,
        items: b.items.map((it) => ({
          productId: it.product.id,
          slotCode: it.slotCode,
          quantity: it.quantity,
          name: it.product.name,
          sku: it.product.sku,
          slug: it.product.slug,
          price: Number(it.product.price),
          inStock: it.product.isActive && it.product.stock > 0,
          categoryCode: it.product.category.code,
        })),
      }))}
      vouchers={vouchers.map((v) => ({
        id: v.id,
        code: v.code,
        discountType: v.discountType,
        discountValue: Number(v.discountValue),
        minOrderAmount: Number(v.minOrderAmount),
        maxDiscount: v.maxDiscount ? Number(v.maxDiscount) : null,
        categoryName: v.category?.name ?? null,
        usageLimit: v.usageLimit,
        endAt: v.endAt.toISOString(),
        remaining: Math.max(0, v.usageLimit - v.usedCount),
      }))}
      returns={returns.map((r) => ({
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
      }))}
    />
  );
}

export default function AccountPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5 px-3 py-6 sm:px-5 lg:px-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <AccountContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
