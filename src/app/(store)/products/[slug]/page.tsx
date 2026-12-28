import { ModuleSkeleton } from "@/components/layout/module-skeleton";

export default function ProductDetailPage() {
  return (
    <ModuleSkeleton
      route="/products/[slug]"
      title="Chi tiết Sản phẩm, Thông số kỹ thuật & Schema Markup SEO"
      subtitle="Trang chi tiết từng linh kiện PC, hiển thị thông số kỹ thuật từ ProductSpec, sản phẩm thường mua kèm và dữ liệu có cấu trúc JSON-LD cho Google."
      filePath="src/app/(store)/products/[slug]/page.tsx"
      owners={[
        {
          role: "SV2",
          task: "Dựng giao diện chi tiết SP, bảng thông số, nút Thêm giỏ/Build PC, gắn Schema Markup JSON-LD (Product, AggregateRating, BreadcrumbList) & tracking product_view.",
        },
        {
          role: "SV1",
          task: "Cung cấp API GET /api/products/[slug] trả về chi tiết sản phẩm, ProductSpec và danh sách sản phẩm hay mua kèm từ OrderItem.",
        },
      ]}
      requirements={[
        "generateMetadata() sinh Meta Title, Description & Open Graph động theo từng sản phẩm.",
        "Gắn thẻ <script type=\"application/ld+json\"> chuẩn Schema.org (Product + AggregateRating hiển thị sao trên Google + BreadcrumbList).",
        "Bảng thông số kỹ thuật đầy đủ (SKU, brand, socket, ramType, tdpWatt, vgaLengthMm...).",
        "Mục 'Thường được mua cùng' gợi ý linh kiện đồng bộ và tự động bắn event product_view + add_to_cart.",
      ]}
      apis={[
        {
          method: "GET",
          endpoint: "/api/products/[slug]",
          note: "Trả chi tiết sản phẩm + ProductSpec + gợi ý mua kèm.",
        },
        {
          method: "POST",
          endpoint: "/api/events",
          note: "Bắn product_view khi mở trang & add_to_cart khi bấm thêm giỏ.",
        },
      ]}
      resources={[
        "src/app/(store)/products/[slug]/page.tsx",
        "src/lib/contracts.ts (EVENT_NAMES)",
      ]}
      wireframeBlocks={[
        {
          title: "Breadcrumb & Khu vực Ảnh + Giá + CTA",
          description: "Ảnh sản phẩm lớn bên trái; tên, rating sao, SKU, tồn kho, giá VND, chọn số lượng và nút Thêm vào giỏ / Lắp vào Build PC bên phải.",
          span: "full",
        },
        {
          title: "Bảng thông số kỹ thuật (ProductSpec)",
          description: "Hiển thị Socket, chuẩn RAM, TDP, kích thước VGA/Case và specJson.",
        },
        {
          title: "Linh kiện thường được mua kèm",
          description: "4 thẻ sản phẩm liên quan trích xuất từ lịch sử OrderItem.",
        },
      ]}
      prevLink={{ href: "/products", label: "Danh mục sản phẩm" }}
      nextLink={{ href: "/build-pc", label: "Build PC Studio" }}
    />
  );
}
