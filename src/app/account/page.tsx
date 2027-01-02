import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AccountPortal } from "@/components/account/account-portal";
import { getSessionUser } from "@/lib/auth";
import prisma from "@/lib/prisma";

async function AccountContent() {
  await connection();
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account");

  const [orders, builds, vouchers] = await Promise.all([
    prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        items: { include: { product: { select: { name: true, slug: true, sku: true } } } },
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
      },
      take: 30,
    }),
    prisma.pcBuild.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { items: true } } },
      take: 20,
    }),
    prisma.voucher.findMany({
      where: { isActive: true, endAt: { gte: new Date() } },
      orderBy: { discountValue: "desc" },
    }),
  ]);

  return (
    <AccountPortal
      user={{
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone ?? null,
        role: user.role,
      }}
      orders={orders.map((o) => ({
        id: o.id,
        orderCode: o.orderCode,
        status: o.status,
        subtotal: Number(o.subtotal),
        discountAmount: Number(o.discountAmount),
        shippingFee: Number(o.shippingFee),
        totalAmount: Number(o.totalAmount),
        province: o.province,
        distanceKm: Number(o.distanceKm),
        createdAt: o.createdAt.toISOString(),
        paymentMethod: o.payments[0]?.paymentMethod ?? null,
        paymentStatus: o.payments[0]?.paymentStatus ?? null,
        installmentMonths: o.payments[0]?.installmentMonths ?? null,
        monthlyPayment: o.payments[0]?.monthlyPayment ? Number(o.payments[0].monthlyPayment) : null,
        items: o.items.map((it) => ({
          id: it.id,
          quantity: it.quantity,
          unitPrice: Number(it.unitPrice),
          productName: it.product.name,
          productSlug: it.product.slug,
          productSku: it.product.sku,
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
        itemCount: b._count.items,
      }))}
      vouchers={vouchers.map((v) => ({
        id: v.id,
        code: v.code,
        discountType: v.discountType,
        discountValue: Number(v.discountValue),
        minOrderAmount: Number(v.minOrderAmount),
        maxDiscount: v.maxDiscount ? Number(v.maxDiscount) : null,
        endAt: v.endAt.toISOString(),
        remaining: Math.max(0, v.usageLimit - v.usedCount),
      }))}
    />
  );
}

export default function AccountPage() {
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5 px-3 py-6 sm:px-5 lg:px-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
        Tài khoản Khách hàng
      </h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <AccountContent />
      </Suspense>
    </div>
  );
}
