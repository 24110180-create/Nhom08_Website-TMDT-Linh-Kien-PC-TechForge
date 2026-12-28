import { ModuleSkeleton } from "@/components/layout/module-skeleton";

export default function AdminProductsPage() {
  return (
    <ModuleSkeleton
      route="/admin/products"
      title="Quản lý Sản phẩm, Giá vốn & Tồn kho (STAFF / ADMIN)"
      subtitle="Trang quản trị danh mục 8 loại linh kiện PC, cập nhật giá vốn (costPrice), giá bán (salePrice), tồn kho và thông số kỹ thuật ProductSpec."
      filePath="src/app/admin/products/page.tsx"
      owners={[
        {
          role: "SV1",
          task: "Viết API CRUD /api/products (POST/PATCH/DELETE) bảo vệ RBAC cho STAFF/ADMIN.",
        },
        {
          role: "SV3",
          task: "Dựng giao diện bảng quản lý sản phẩm, form thêm/sửa nhanh tồn kho và giá vốn phục vụ tính biên lợi nhuận.",
        },
      ]}
      requirements={[
        "Bảng danh sách sản phẩm kèm SKU, Danh mục, Giá vốn, Giá bán, Tồn kho, Trạng thái hoạt động.",
        "Thêm mới / cập nhật sản phẩm và các thông số ProductSpec (socket, ramType, tdpWatt, vgaLengthMm...).",
        "Chỉ cho phép role STAFF hoặc ADMIN truy cập.",
      ]}
      apis={[
        {
          method: "GET",
          endpoint: "/api/products?limit=100",
          note: "Lấy danh sách sản phẩm quản trị.",
        },
        {
          method: "POST",
          endpoint: "/api/products",
          note: "Tạo mới sản phẩm + ProductSpec (STAFF/ADMIN).",
        },
      ]}
      resources={["src/app/admin/layout.tsx", "zod"]}
      wireframeBlocks={[
        {
          title: "Thanh công cụ Quản trị Sản phẩm",
          description: "Lọc theo danh mục, tìm SKU & nút '+ Thêm linh kiện mới'.",
          span: "full",
        },
        {
          title: "Bảng dữ liệu Sản phẩm & Tồn kho",
          description: "Hiển thị SKU, Tên, Giá vốn, Giá bán, Tồn kho, Sửa/Ẩn.",
          span: "full",
        },
      ]}
      prevLink={{ href: "/admin/dashboard", label: "BI Dashboard" }}
      nextLink={{ href: "/admin/orders", label: "Quản lý Đơn hàng" }}
    />
  );
}
