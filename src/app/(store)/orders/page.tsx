import { ModuleSkeleton } from "@/components/layout/module-skeleton";

export default function CustomerOrdersPage() {
  return (
    <ModuleSkeleton
      route="/orders"
      title="Đơn hàng của tôi & Theo dõi trạng thái (CUSTOMER)"
      subtitle="Cho phép khách hàng đã đăng nhập xem lại lịch sử đơn hàng, trạng thái xử lý/giao nhận, phương thức thanh toán (VNPay / COD / Trả góp) và cấu hình PC đã đặt."
      filePath="src/app/(store)/orders/page.tsx"
      owners={[
        {
          role: "SV1",
          task: "Cung cấp API GET /api/orders (lọc đúng userId từ JWT khi role là CUSTOMER, không cho xem đơn của người khác).",
        },
        {
          role: "SV2",
          task: "Dựng giao diện danh sách đơn hàng của khách, badge trạng thái PENDING → CONFIRMED → SHIPPED → DELIVERED và chi tiết OrderItem.",
        },
      ]}
      requirements={[
        "Kiểm tra đăng nhập (401 nếu chưa đăng nhập) và chỉ trả đơn hàng thuộc về đúng khách hàng đó.",
        "Hiển thị mã đơn (TFO-...), ngày đặt, tổng tiền, trạng thái đơn, trạng thái thanh toán Payment & lịch trả góp (nếu có).",
      ]}
      apis={[
        {
          method: "GET",
          endpoint: "/api/orders",
          note: "Trả danh sách đơn hàng của user đang đăng nhập (kèm OrderItem & Payment).",
        },
      ]}
      resources={["src/lib/api-response.ts", "src/components/store/"]}
      wireframeBlocks={[
        {
          title: "Danh sách Đơn hàng cá nhân",
          description: "Mỗi thẻ đơn hàng gồm mã TFO-..., trạng thái giao nhận, phương thức thanh toán & nút xem chi tiết sản phẩm.",
          span: "full",
        },
      ]}
      prevLink={{ href: "/checkout", label: "Checkout & VNPay" }}
      nextLink={{ href: "/verify-quote", label: "Xác thực báo giá QR" }}
    />
  );
}
