import { ModuleSkeleton } from "@/components/layout/module-skeleton";

export default function AdminDashboardPage() {
  return (
    <ModuleSkeleton
      route="/admin/dashboard"
      title="Interactive Analytics Dashboard & Giám sát An toàn (BI)"
      subtitle="Trung tâm phân tích dữ liệu kinh doanh, phễu chuyển đổi Build PC, mạng lưới linh kiện hay mua kèm và giám sát bảo mật hệ thống (chỉ cho phép role ADMIN)."
      filePath="src/app/admin/dashboard/page.tsx"
      owners={[
        {
          role: "SV3",
          task: "Thiết kế truy vấn tổng hợp dữ liệu (3–6 tháng, 200–500 đơn), xây dựng API /api/analytics + /api/analytics/drilldown và 5 biểu đồ tương tác Apache ECharts có Cross-filtering & Drill-down.",
        },
        {
          role: "SV1",
          task: "Bảo vệ route /admin/dashboard và /api/analytics/* bằng RBAC role ADMIN (chặn 401/403 & ghi UNAUTHORIZED_RBAC_ACCESS vào SecurityLog).",
        },
      ]}
      requirements={[
        "Bộ lọc động ở đầu trang: Khoảng thời gian (7d / 30d / 90d / 180d), Danh mục, Kênh UTM, Mức độ SecurityLog.",
        "4 KPI Cards tổng quan: Doanh thu, Lợi nhuận gộp & Biên %, Tỷ lệ chuyển đổi Build PC, Số cảnh báo bảo mật.",
        "Biểu đồ 1 (Bắt buộc Đề tài 3): Biểu đồ mạng (Network / Sankey / Chord) các cặp linh kiện hay được mua kèm nhau từ OrderItem.",
        "Biểu đồ 2 (Bắt buộc Đề tài 3): Phân tích doanh thu, giá vốn & biên lợi nhuận theo danh mục.",
        "Biểu đồ 3 (Bắt buộc Đề tài 3): Phễu chuyển đổi từ công cụ Build PC (build_pc_start → purchase) từ EventLog.",
        "Biểu đồ 4: Chuỗi thời gian doanh thu / traffic theo kênh UTM (seo_organic, user_share, social_ads, email_remarketing, direct).",
        "Biểu đồ 5 & Bảng: Giám sát an toàn vận hành (SecurityLog theo mức độ LOW→CRITICAL, lỗi checksum VNPay, login sai, tỷ lệ đơn hủy CANCELLED bất thường & cảnh báo click ảo từ EventLog).",
        "Tương tác bắt buộc: Click phần tử trên biểu đồ để Cross-filter các biểu đồ khác & Drill-down xem chi tiết SKU.",
      ]}
      apis={[
        {
          method: "GET",
          endpoint: "/api/analytics?range=180d&category=ALL&utmSource=ALL",
          note: "Trả toàn bộ KPI, dữ liệu 5 biểu đồ và danh sách SecurityLog (chỉ ADMIN).",
        },
        {
          method: "GET",
          endpoint: "/api/analytics/drilldown?category=VGA&range=180d",
          note: "Trả chi tiết từng SKU bán ra khi người dùng Drill-down.",
        },
      ]}
      resources={[
        "echarts",
        "src/components/dashboard/",
        "prisma/seed/ (200–500 đơn hàng & EventLog)",
      ]}
      wireframeBlocks={[
        {
          title: "Thanh Bộ lọc động & 4 KPI Cards",
          description: "Lọc 7d/30d/90d/180d, Danh mục, Kênh UTM + 4 thẻ số liệu so sánh % kỳ trước.",
          span: "full",
        },
        {
          title: "Biểu đồ Mạng mua kèm (Network/Sankey) & Biên lợi nhuận danh mục",
          description: "Click vào cột danh mục hoặc node để lọc chéo (Cross-filter) và mở Drill-down SKU.",
        },
        {
          title: "Phễu chuyển đổi Build PC & Chuỗi thời gian theo UTM",
          description: "Đo tỷ lệ chuyển đổi từ Build PC đến Mua hàng và nguồn traffic hiệu quả nhất.",
        },
        {
          title: "Khu vực Giám sát An toàn Vận hành (SecurityLog)",
          description: "Thống kê cảnh báo theo mức độ + Bảng log realtime lỗi checksum VNPay, brute-force login, truy cập trái phép RBAC.",
          span: "full",
        },
      ]}
      prevLink={{ href: "/verify-quote", label: "Xác thực báo giá QR" }}
      nextLink={{ href: "/admin/products", label: "Quản lý Sản phẩm" }}
    />
  );
}
