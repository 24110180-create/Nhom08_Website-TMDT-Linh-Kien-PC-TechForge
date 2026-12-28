import { ModuleSkeleton } from "@/components/layout/module-skeleton";

export default function RegisterPage() {
  return (
    <ModuleSkeleton
      route="/register"
      title="Đăng ký Tài khoản Khách hàng (CUSTOMER)"
      subtitle="Cho phép khách hàng mới tạo tài khoản với kiểm tra dữ liệu đầu vào chặt chẽ và mã hóa mật khẩu an toàn."
      filePath="src/app/register/page.tsx"
      owners={[
        {
          role: "SV1",
          task: "Viết API POST /api/auth/register: validate Zod, kiểm tra trùng email (409 CONFLICT), hash mật khẩu bằng bcryptjs và gán mặc định role CUSTOMER.",
        },
        {
          role: "SV2",
          task: "Dựng form đăng ký Responsive (Họ tên, Email, SĐT, Mật khẩu) và chuyển hướng sau khi đăng ký thành công.",
        },
      ]}
      requirements={[
        "Validate định dạng email, độ dài mật khẩu và chống XSS ở họ tên/SĐT.",
        "Không cho phép client tự gửi trường role để leo thang đặc quyền (luôn ép CUSTOMER ở backend).",
      ]}
      apis={[
        {
          method: "POST",
          endpoint: "/api/auth/register",
          note: "Tạo tài khoản mới và trả về JWT phiên đăng nhập.",
        },
      ]}
      resources={["bcryptjs + zod", "src/lib/api-response.ts"]}
      wireframeBlocks={[
        {
          title: "Form Đăng ký tài khoản (Center Card)",
          description: "Họ và tên, Email, Số điện thoại, Mật khẩu, Xác nhận mật khẩu & link quay lại /login.",
          span: "full",
        },
      ]}
      prevLink={{ href: "/login", label: "Đăng nhập" }}
      nextLink={{ href: "/products", label: "Danh mục sản phẩm" }}
    />
  );
}
