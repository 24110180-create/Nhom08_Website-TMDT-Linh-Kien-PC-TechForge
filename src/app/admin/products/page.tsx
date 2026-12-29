
import type { Metadata } from "next";
import ProductManagementClient from "@/components/admin/products/product-management-client";

export const metadata: Metadata = {
  title: "Quản lý sản phẩm | TechForge",
  description: "Quản lý danh mục và thông tin linh kiện PC.",
};

export default function AdminProductsPage() {
  return <ProductManagementClient />;
}
