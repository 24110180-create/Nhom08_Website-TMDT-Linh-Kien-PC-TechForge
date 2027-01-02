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
  const hasReturn = typeof sp.paymentStatus === "string" && sp.paymentStatus.length > 0;
  return (
    <>
      <CheckoutStepper active={hasReturn ? 3 : 2} />
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
            {hasReturn ? "Kết quả thanh toán" : "Thanh toán & Vận chuyển"}
          </h1>
          <p className="mt-0.5 text-xs text-[#475569]">
            {hasReturn
              ? "Hệ thống đã đối chiếu chữ ký số HMAC-SHA512 và cập nhật trạng thái đơn hàng."
              : "Chọn địa chỉ giao hàng chính xác để tự động tính phí ship, sau đó thanh toán an toàn qua VNPay Sandbox."}
          </p>
        </div>
      </div>
      <CheckoutClient
        initialVoucher={typeof sp.voucher === "string" ? sp.voucher : ""}
        returnOrderCode={typeof sp.order === "string" ? sp.order : ""}
        returnPaymentStatus={typeof sp.paymentStatus === "string" ? sp.paymentStatus : ""}
      />
    </>
  );
}

export default function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5 px-3 py-6 sm:px-5 lg:px-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <CheckoutContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
