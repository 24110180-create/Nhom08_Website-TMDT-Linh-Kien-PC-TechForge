import type { Metadata } from "next";

import OrderManagementClient from "@/components/admin/orders/order-management-client";

export const metadata: Metadata = {
  title: "Quản lý đơn hàng | TechForge",
  description:
    "Quản lý, theo dõi và cập nhật trạng thái đơn hàng.",
};

export default function AdminOrdersPage() {
  return <OrderManagementClient />;
}