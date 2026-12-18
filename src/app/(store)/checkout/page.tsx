import { Suspense } from "react";
import type { Metadata } from "next";
import { CheckoutClient } from "@/components/checkout/checkout-client";

export const metadata: Metadata = {
  title: "Thanh toán & Giao hàng",
  description:
    "Thanh toán đơn hàng TechForge PC qua VNPay Sandbox, COD hoặc Trả góp kèm bản đồ tính phí giao hàng OpenStreetMap.",
};

async function CheckoutLoader({
  searchParams,
}: {
  searchParams: Promise<{ paymentStatus?: string; orderCode?: string }>;
}) {
  const sp = await searchParams;
  return (
    <CheckoutClient
      initialPaymentStatus={sp.paymentStatus}
      initialOrderCode={sp.orderCode}
    />
  );
}

export default function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ paymentStatus?: string; orderCode?: string }>;
}) {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          Thanh toán &amp; Vận chuyển TechForge PC
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Chọn điểm giao hàng trên bản đồ Leaflet/OSM và phương thức thanh toán VNPay Sandbox, COD hoặc Trả góp.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-[460px] animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" />
        }
      >
        <CheckoutLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
