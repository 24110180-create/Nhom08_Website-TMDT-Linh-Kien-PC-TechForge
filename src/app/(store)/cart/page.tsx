import { ModuleSkeleton } from "@/components/layout/module-skeleton";

export default function CartPage() {
  return (
    <ModuleSkeleton
      route="/cart"
      title="Giỏ hàng, Voucher & Remarketing theo phân khúc cấu hình"
      subtitle="Quản lý danh sách linh kiện chuẩn bị mua, áp dụng mã giảm giá tự động theo phân khúc cấu hình (GAMING / WORKSTATION / OFFICE) và xem mẫu Email Remarketing."
      filePath="src/app/(store)/cart/page.tsx"
      owners={[
        {
          role: "SV2",
          task: "Quản lý state giỏ hàng (thêm/sửa/xóa số lượng), hiển thị banner & voucher Remarketing theo phân khúc cấu hình, giao diện preview RemarketingEmail và bắn event add_to_cart.",
        },
      ]}
      requirements={[
        "Thay đổi số lượng, xóa từng sản phẩm, tự động tính tạm tính & giảm giá voucher.",
        "Áp dụng cơ chế Remarketing theo nhóm cấu hình (VD: giảm riêng cho cấu hình GAMING / WORKSTATION / OFFICE).",
        "Hỗ trợ xem trước / gửi thử Email Remarketing (React Email + Resend) cho khách bỏ quên giỏ hàng.",
      ]}
      apis={[
        {
          method: "POST",
          endpoint: "/api/email/send",
          note: "Gửi hoặc trả về HTML preview cho RemarketingEmail.",
        },
        {
          method: "POST",
          endpoint: "/api/events",
          note: "Ghi sự kiện add_to_cart / begin_checkout.",
        },
      ]}
      resources={[
        "src/components/store/",
        "src/components/emails/",
        "@react-email/components + resend",
      ]}
      wireframeBlocks={[
        {
          title: "Banner Remarketing theo phân khúc cấu hình",
          description: "Gợi ý mã giảm giá tương ứng với bộ PC khách vừa build hoặc đang có trong giỏ.",
          span: "full",
        },
        {
          title: "Danh sách sản phẩm trong giỏ (8 cột)",
          description: "Ảnh, tên SP, đơn giá, bộ tăng giảm số lượng, thành tiền, nút xóa.",
        },
        {
          title: "Tóm tắt đơn & Nhập mã khuyến mãi (4 cột)",
          description: "Ô nhập voucher, tổng tiền, nút 'Tiến hành thanh toán' (/checkout) & nút xem Email Remarketing.",
        },
      ]}
      prevLink={{ href: "/build-pc", label: "Build PC Studio" }}
      nextLink={{ href: "/checkout", label: "Thanh toán & VNPay" }}
    />
  );
}
