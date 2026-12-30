import type { Metadata } from "next";
import { CheckoutClient } from "@/components/store/checkout-client";
import { loadCatalogFromManifest } from "@/lib/catalog-manifest";

export const metadata: Metadata = {
  title: "Thanh toán | TechForge PC",
  description: "Hoàn tất thông tin giao hàng, áp dụng voucher và thanh toán đơn hàng TechForge PC.",
};

export default function CheckoutPage() {
  const items = loadCatalogFromManifest();
  return <CheckoutClient items={items} />;
}