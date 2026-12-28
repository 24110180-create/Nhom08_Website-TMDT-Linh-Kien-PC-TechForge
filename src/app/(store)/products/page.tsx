import { ModuleSkeleton } from "@/components/layout/module-skeleton";

export default function ProductsPage() {
  return (
    <ModuleSkeleton
      route="/products"
      title="Danh mục Linh kiện PC & Bộ lọc đa tiêu chí"
      subtitle="Trang hiển thị toàn bộ 8 nhóm linh kiện PC, hỗ trợ tìm kiếm, lọc theo danh mục/hãng/khoảng giá/socket/chuẩn RAM và phân trang."
      filePath="src/app/(store)/products/page.tsx"
      owners={[
        {
          role: "SV2",
          task: "Dựng giao diện danh sách sản phẩm, thanh tìm kiếm, bộ lọc sidebar Responsive và component ProductCard.",
        },
        {
          role: "SV1",
          task: "Viết API GET /api/products hỗ trợ query filter (category, search, brand, minPrice, maxPrice, socket, ramType, sort).",
        },
      ]}
      requirements={[
        "Hiển thị tối thiểu 50–100 sản phẩm chia đều 8 danh mục (CPU, MAINBOARD, RAM, VGA, SSD, PSU, CASE, COOLER).",
        "Lọc đa tiêu chí theo danh mục, hãng, khoảng giá và thông số kỹ thuật trong ProductSpec.",
        "Hiển thị giá bán, tồn kho, đánh giá sao và nút thêm nhanh vào giỏ / chuyển sang Build PC.",
        "Tối ưu SEO danh mục (Meta title/description, Canonical, URL query sạch).",
      ]}
      apis={[
        {
          method: "GET",
          endpoint: "/api/products?category=CPU&search=&page=1&limit=24",
          note: "Lấy danh sách sản phẩm kèm category và spec.",
        },
        {
          method: "POST",
          endpoint: "/api/events",
          note: "Ghi sự kiện page_view / lọc sản phẩm kèm utmSource.",
        },
      ]}
      resources={[
        "src/components/store/",
        "public/images/products/*.jpg",
        "src/lib/contracts.ts",
      ]}
      wireframeBlocks={[
        {
          title: "Thanh tìm kiếm & Bộ lọc nhanh (Top Bar)",
          description: "Ô tìm kiếm theo tên/SKU, dropdown sắp xếp theo giá / đánh giá / mới nhất.",
          span: "full",
        },
        {
          title: "Sidebar bộ lọc (3 cột)",
          description: "Checkbox Danh mục, Thương hiệu, Socket (AM5/LGA1700), Chuẩn RAM (DDR4/DDR5), Khoảng giá.",
        },
        {
          title: "Lưới thẻ sản phẩm (9 cột)",
          description: "Grid 2–3 cột hiển thị ảnh, badge danh mục, tên SP, thông số tóm tắt, giá VND, nút Thêm giỏ.",
        },
      ]}
      prevLink={{ href: "/", label: "Bảng điều phối" }}
      nextLink={{ href: "/products/demo-cpu", label: "Xem khung Chi tiết SP" }}
    />
  );
}
