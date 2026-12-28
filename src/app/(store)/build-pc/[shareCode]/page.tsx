import { ModuleSkeleton } from "@/components/layout/module-skeleton";

export default function SharedBuildPage() {
  return (
    <ModuleSkeleton
      route="/build-pc/[shareCode]"
      title="Xem & Clone Cấu hình PC Chia sẻ (User-Generated Traffic)"
      subtitle="Trang đích khi người dùng bấm vào link chia sẻ cấu hình (Affiliate / Referral nội bộ) kèm tham số ?utm_source=user_share để thu hút traffic tự nhiên."
      filePath="src/app/(store)/build-pc/[shareCode]/page.tsx"
      owners={[
        {
          role: "SV2",
          task: "Dựng giao diện xem chi tiết 8 linh kiện trong cấu hình, nút 'Clone vào Studio' và 'Mua cả bộ', tự động lưu utm_source=user_share để đo hiệu quả lan truyền.",
        },
        {
          role: "SV1",
          task: "Truy vấn PcBuild theo shareCode (kèm PcBuildItem & ProductSpec) và hỗ trợ xuất báo giá PDF hoặc nạp vào giỏ hàng.",
        },
      ]}
      requirements={[
        "Hiển thị tên cấu hình, mã shareCode (TFB-...), phân khúc, tổng công suất, trạng thái tương thích và bảng 8 linh kiện.",
        "Nút 'Clone cấu hình' chuyển sang /build-pc kèm toàn bộ linh kiện đã chọn.",
        "Nút 'Mua cả bộ' đưa đủ 8 linh kiện vào giỏ hàng và giữ nguyên utmSource=user_share đến bước thanh toán.",
        "Ghi nhận pagePath + utmSource=user_share vào EventLog để Dashboard đếm chính xác lượt click, lượt clone và tỷ lệ chuyển đổi ra đơn từ link chia sẻ.",
      ]}
      apis={[
        {
          method: "GET",
          endpoint: "/api/build-pc?shareCode=TFB-00031",
          note: "Lấy thông tin PcBuild & 8 món linh kiện theo shareCode.",
        },
        {
          method: "POST",
          endpoint: "/api/events",
          note: "Ghi nhận page_view với utmSource=user_share.",
        },
      ]}
      resources={[
        "src/components/build-pc/",
        "src/lib/contracts.ts (UTM_SOURCES)",
      ]}
      wireframeBlocks={[
        {
          title: "Header Cấu hình chia sẻ",
          description: "Tên cấu hình, badge phân khúc GAMING/WORKSTATION/OFFICE, tổng giá & nút Copy link chia sẻ.",
          span: "full",
        },
        {
          title: "Bảng 8 linh kiện & Nút hành động",
          description: "Danh sách linh kiện kèm đơn giá, nút Clone vào Studio và Mua cả bộ.",
          span: "full",
        },
      ]}
      prevLink={{ href: "/build-pc", label: "Build PC Studio" }}
      nextLink={{ href: "/cart", label: "Giỏ hàng & Remarketing" }}
    />
  );
}
