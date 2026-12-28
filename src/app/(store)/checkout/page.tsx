import { ModuleSkeleton } from "@/components/layout/module-skeleton";

export default function CheckoutPage() {
  return (
    <ModuleSkeleton
      route="/checkout"
      title="Checkout — Bản đồ giao hàng, Trả góp & VNPay Sandbox"
      subtitle="Hoàn tất đơn hàng với dịch vụ bản đồ Leaflet/OSM tính khoảng cách & phí ship, bảng tính trả góp 3/6/9/12 tháng, thanh toán VNPay Sandbox và gửi Email xác nhận."
      filePath="src/app/(store)/checkout/page.tsx"
      owners={[
        {
          role: "SV2",
          task: "Dựng form thông tin nhận hàng, bảng chọn phương thức thanh toán (VNPAY / COD / INSTALLMENT 3–12 tháng), nhúng bản đồ chọn điểm giao & bắn event begin_checkout / purchase.",
        },
        {
          role: "SV1",
          task: "Xây dựng API tạo đơn hàng (/api/orders, trừ kho transaction, lưu utmSource), tạo URL VNPay (/api/payment/vnpay/create), xác thực Return/IPN HMAC-SHA512 & gửi OrderConfirmEmail.",
        },
      ]}
      requirements={[
        "Dịch vụ bản đồ Leaflet / OpenStreetMap: chọn tọa độ giao hàng, tính khoảng cách Haversine từ kho tới khách và quy đổi phí ship.",
        "Thanh toán trả góp mô phỏng: chọn kỳ hạn 3 / 6 / 9 / 12 tháng, hiển thị số tiền góp mỗi tháng.",
        "Thanh toán VNPay Sandbox (HMAC-SHA512) + chế độ Demo Checkout khi chưa cấu hình merchant key + nút test giả lập sai Checksum ghi SecurityLog.",
        "Gửi / xem trước Email xác nhận đơn hàng sau khi thanh toán thành công.",
      ]}
      apis={[
        {
          method: "POST",
          endpoint: "/api/orders",
          note: "Validate Zod, sanitize XSS, kiểm tra tồn kho và tạo Order + OrderItem + Payment.",
        },
        {
          method: "POST",
          endpoint: "/api/payment/vnpay/create",
          note: "Sinh URL thanh toán VNPay có chữ ký HMAC-SHA512.",
        },
        {
          method: "GET",
          endpoint: "/api/payment/vnpay-return",
          note: "Kiểm tra vnp_SecureHash; nếu sai thì từ chối & ghi SecurityLog (INVALID_PAYMENT_CHECKSUM).",
        },
        {
          method: "POST",
          endpoint: "/api/email/send",
          note: "Gửi hoặc preview OrderConfirmEmail.",
        },
      ]}
      resources={[
        "leaflet + react-leaflet",
        "src/components/map/",
        "src/components/checkout/",
        "zod + resend",
      ]}
      wireframeBlocks={[
        {
          title: "Thông tin người nhận & Bản đồ giao hàng Leaflet/OSM (7 cột)",
          description: "Họ tên, SĐT, Email, Địa chỉ + Bản đồ click chọn vị trí tính km & phí vận chuyển.",
        },
        {
          title: "Phương thức thanh toán & Tóm tắt đơn (5 cột)",
          description: "Chọn VNPay Sandbox / COD / Trả góp (3–12 tháng), chi tiết phí ship, tổng cộng & nút Đặt hàng.",
        },
      ]}
      prevLink={{ href: "/cart", label: "Giỏ hàng" }}
      nextLink={{ href: "/verify-quote", label: "Xác thực báo giá QR" }}
    />
  );
}
