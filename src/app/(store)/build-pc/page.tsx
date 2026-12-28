import { ModuleSkeleton } from "@/components/layout/module-skeleton";

export default function BuildPcPage() {
  return (
    <ModuleSkeleton
      route="/build-pc"
      title="Build PC Studio — Kiểm tra tương thích & Báo giá ký số"
      subtitle="Công cụ lắp ráp 8 slot linh kiện theo thời gian thực, kiểm tra tương thích CPU–Mainboard–RAM–PSU–VGA–Case, AI tư vấn cấu hình, chia sẻ link và xuất PDF ký số QR."
      filePath="src/app/(store)/build-pc/page.tsx"
      owners={[
        {
          role: "SV2",
          task: "Dựng giao diện 8 slot chọn linh kiện, thanh tiến trình công suất PSU, banner cảnh báo tương thích, popup AI Advisor và bắn event build_pc_start / build_pc_complete.",
        },
        {
          role: "SV1",
          task: "Hoàn thiện API lưu/tải cấu hình (/api/build-pc), tự động build theo ngân sách (/api/build-pc/auto), AI Advisor (/api/ai-advisor) & xuất PDF ký số RSA + QR (/api/build-pc/quotation).",
        },
      ]}
      requirements={[
        "Kiểm tra tương thích thời gian thực bằng checkPcCompatibility(): Socket, DDR4/DDR5, số khe RAM, tổng RAM, công suất PSU ≥ 1.25×(CPU+VGA+100W), chiều dài VGA ≤ Case.",
        "Nút bật/tắt 'Chỉ hiện linh kiện tương thích' và phân loại phân khúc (GAMING / WORKSTATION / OFFICE).",
        "Tích hợp AI Advisor gợi ý 8 linh kiện thật theo ngân sách & nhu cầu.",
        "Lưu & Chia sẻ cấu hình ra link /build-pc/[shareCode]?utm_source=user_share.",
        "Xuất báo giá PDF Tiếng Việt (font Roboto) có băm SHA-256, chữ ký số RSA và mã QR trỏ về /verify-quote.",
      ]}
      apis={[
        {
          method: "GET",
          endpoint: "/api/build-pc",
          note: "Lấy danh sách linh kiện kèm ProductSpec cho 8 slot.",
        },
        {
          method: "POST",
          endpoint: "/api/build-pc",
          note: "Kiểm tra tương thích server-side, lưu PcBuild & trả shareCode.",
        },
        {
          method: "POST",
          endpoint: "/api/ai-advisor",
          note: "Gợi ý cấu hình theo ngân sách (Gemini API / local fallback).",
        },
        {
          method: "POST",
          endpoint: "/api/build-pc/quotation",
          note: "Sinh bản ghi Quotation + trả file PDF ký số RSA kèm QR.",
        },
      ]}
      resources={[
        "src/lib/compatibility.ts (đã có sẵn)",
        "public/fonts/Roboto-Regular.ttf",
        "pdf-lib + @pdf-lib/fontkit + qrcode",
      ]}
      wireframeBlocks={[
        {
          title: "Thanh trạng thái Tương thích & Công suất PSU (Sticky Top)",
          description: "Hiển thị lỗi đỏ (VD: SOCKET_MISMATCH) hoặc xanh hợp lệ, thanh tiến trình Wattage (1.25×TDP) và badge phân khúc.",
          span: "full",
        },
        {
          title: "Danh sách 8 Slot linh kiện (8 cột)",
          description: "CPU, Mainboard, RAM (chọn số thanh), VGA, SSD, PSU, Case, Cooler + Modal chọn nhanh có lọc tương thích.",
        },
        {
          title: "Tóm tắt cấu hình & Hành động (4 cột)",
          description: "Tổng tiền VND, nút AI Tư vấn, Chia sẻ link, Xuất PDF ký số QR và Mua cả bộ.",
        },
      ]}
      prevLink={{ href: "/products", label: "Danh mục sản phẩm" }}
      nextLink={{ href: "/build-pc/TFB-DEMO", label: "Trang cấu hình chia sẻ" }}
    />
  );
}
