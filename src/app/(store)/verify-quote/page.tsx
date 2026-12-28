import { ModuleSkeleton } from "@/components/layout/module-skeleton";

export default function VerifyQuotePage() {
  return (
    <ModuleSkeleton
      route="/verify-quote"
      title="Xác thực Chữ ký số Báo giá PDF (RSA-2048 & SHA-256)"
      subtitle="Trang đích khi quét mã QR trên file PDF báo giá: kiểm tra tính toàn vẹn nội dung, hạn hiệu lực báo giá và chữ ký số RSA."
      filePath="src/app/(store)/verify-quote/page.tsx"
      owners={[
        {
          role: "SV1",
          task: "Viết API GET /api/build-pc/quotation/verify?code=TFQ-... đối chiếu docHashSha256, digitalSignature (RSA) và kiểm tra expiresAt / isRevoked.",
        },
        {
          role: "SV2",
          task: "Dựng giao diện nhập mã verifyCode hoặc tự đọc ?code=... từ QR, hiển thị thẻ kết quả Hợp lệ / Bị giả mạo / Hết hạn cùng bảng linh kiện báo giá.",
        },
      ]}
      requirements={[
        "Tự động tra cứu khi mở link /verify-quote?code=TFQ-... từ mã QR trên file PDF.",
        "Cho phép nhập mã báo giá thủ công để kiểm tra.",
        "Hiển thị rõ trạng thái chữ ký RSA, mã băm SHA-256, ngày hết hạn và danh sách 8 linh kiện trong cấu hình.",
      ]}
      apis={[
        {
          method: "GET",
          endpoint: "/api/build-pc/quotation/verify?code=TFQ-000016",
          note: "Kiểm tra chữ ký số RSA và trả về thông tin Quotation + PcBuild.",
        },
      ]}
      resources={[
        "node:crypto (RSA-SHA256)",
        "qrcode",
        "src/components/build-pc/",
      ]}
      wireframeBlocks={[
        {
          title: "Thanh tra cứu mã báo giá (verifyCode)",
          description: "Ô nhập mã TFQ-XXXXXX + nút Xác thực ngay.",
          span: "full",
        },
        {
          title: "Kết quả xác minh chữ ký số",
          description: "Banner xanh (Chữ ký RSA hợp lệ) hoặc đỏ (Dữ liệu không khớp / Đã thu hồi), kèm Hash SHA-256 & chi tiết cấu hình.",
          span: "full",
        },
      ]}
      prevLink={{ href: "/checkout", label: "Checkout & VNPay" }}
      nextLink={{ href: "/admin/dashboard", label: "Admin BI Dashboard" }}
    />
  );
}
