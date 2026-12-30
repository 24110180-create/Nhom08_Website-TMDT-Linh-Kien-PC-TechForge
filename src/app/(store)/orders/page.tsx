import type { Metadata } from "next";
import { OrdersClient } from "@/components/store/orders-client";

export const metadata: Metadata = {
  title: "Đơn hàng của bạn | TechForge PC",
  description: "Theo dõi đơn hàng đã đặt và trạng thái thanh toán tại TechForge PC.",
};

interface OrdersPageProps {
  searchParams: Promise<{
    created?: string;
  }>;
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const params = await searchParams;
  return <OrdersClient createdCode={params.created} />;
}