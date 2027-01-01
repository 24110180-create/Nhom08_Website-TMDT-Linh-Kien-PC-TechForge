import type { Metadata } from "next";
import { CartClient } from "@/components/store/cart-client";
import { loadCatalogFromManifest } from "@/lib/catalog-manifest";

export const metadata: Metadata = {
  title: "Giỏ hàng | TechForge PC",
  description: "Quản lý danh sách linh kiện PC đã chọn và chuyển sang thanh toán.",
};

export default function CartPage() {
  const items = loadCatalogFromManifest();
  return <CartClient items={items} />;
}