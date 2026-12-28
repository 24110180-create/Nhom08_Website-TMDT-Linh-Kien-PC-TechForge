import { ModuleSkeleton } from "@/components/layout/module-skeleton";

export default function AdminOrdersPage() {
  return (
    <ModuleSkeleton
      route="/admin/orders"
      title="Quản lý Đơn hàng & Đối soát Thanh toán (STAFF / ADMIN)"
      subtitle="Theo dõi danh sách đơn hàng, trạng thái xử lý (PENDING → CONFIRMED → SHIPPED → DELIVERED / CANCELLED) và đối soát giao dịch VNPay."
      filePath="src/app/admin/orders/page.tsx"
      owners={[
        {
          role: "SV1",
          task: "Viết API GET/PATCH /api/orders quản lý trạng thái đơn hàng, kiểm tra chuyển trạng thái hợp lệ và phân quyền STAFF/ADMIN.",
        },
        {
          role: "SV3",
          task: "Dựng giao diện bảng đơn hàng, bộ lọc trạng thái/kênh UTM và xem chi tiết Payment (mã VNPay, checksumValid).",
        },
      ]}
      requirements={[
        "Hiển thị mã đơn (TFO-...), khách hàng, tổng tiền, phương thức (VNPAY/COD/INSTALLMENT), trạng thái đơn & trạng thái thanh toán.",
        "Cho phép nhân viên/admin cập nhật trạng thái xử lý và xem chi tiết OrderItem.",
      ]}
      apis={[
        {
          method: "GET",
          endpoint: "/api/orders",
          note: "Danh sách đơn hàng kèm Payment & OrderItem (STAFF/ADMIN).",
        },
        {
          method: "PATCH",
          endpoint: "/api/orders",
          note: "Cập nhật trạng thái đơn hàng.",
        },
      ]}
      resources={["src/app/admin/layout.tsx", "src/lib/api-response.ts"]}
      wireframeBlocks={[
        {
          title: "Bộ lọc Trạng thái Đơn & Phương thức Thanh toán",
          description: "Lọc PENDING / CONFIRMED / SHIPPED / DELIVERED / CANCELLED.",
          span: "full",
        },
        {
          title: "Bảng Đơn hàng & Chi tiết đối soát Payment",
          description: "Xem nhanh txnRef, bankCode, checksumValid và cập nhật trạng thái.",
          span: "full",
        },
      ]}
      prevLink={{ href: "/admin/products", label: "Quản lý Sản phẩm" }}
      nextLink={{ href: "/admin/dashboard", label: "Quay lại BI Dashboard" }}
    />
  );
}
