import type { Metadata } from "next";
import { CartClient } from "@/components/checkout/cart-client";
import { CheckoutStepper } from "@/components/checkout/checkout-stepper";

export const metadata: Metadata = {
  title: "Giỏ hàng & Mã giảm giá",
  description: "Quản lý linh kiện trong giỏ hàng, áp mã Voucher và tiến hành thanh toán tại TechForge PC.",
};

export default function CartPage() {
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5 px-3 py-6 sm:px-5 lg:px-6">
      <CheckoutStepper active={1} />
      <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
        Giỏ hàng của bạn
      </h1>
      <CartClient />
    </div>
  );
}
