import { Suspense } from "react";
import type { Metadata } from "next";
import { CheckoutClient } from "@/components/checkout/checkout-client";
import { CheckoutStepper } from "@/components/checkout/checkout-stepper";

export const metadata: Metadata = {
  title: "Thanh toán — Leaflet Map, VNPay Sandbox & Trả góp",
  description: "Tính phí vận chuyển theo khoảng cách thực tế qua Leaflet Map và thanh toán điện tử an toàn.",
};

async function CheckoutContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  return (
    <CheckoutClient
      initialVoucher={typeof sp.voucher === "string" ? sp.voucher : ""}
      returnOrderCode={typeof sp.order === "string" ? sp.order : ""}
      returnPaymentStatus={typeof sp.paymentStatus === "string" ? sp.paymentStatus : ""}
    />
  );
}

export default function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5 px-3 py-6 sm:px-5 lg:px-6">
      <CheckoutStepper active={3} />
      <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
        Thanh toán &amp; Vận chuyển
      </h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <CheckoutContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
