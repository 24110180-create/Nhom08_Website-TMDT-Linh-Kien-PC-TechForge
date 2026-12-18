import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/dashboard/admin-dashboard-client";

export const metadata: Metadata = {
  title: "Admin BI Dashboard",
  description:
    "Bảng điều khiển phân tích kinh doanh Apache ECharts, Market Basket, Phễu chuyển đổi và Giám sát an toàn hệ thống TechForge PC.",
};

export default function AdminDashboardPage() {
  return <AdminDashboardClient />;
}
