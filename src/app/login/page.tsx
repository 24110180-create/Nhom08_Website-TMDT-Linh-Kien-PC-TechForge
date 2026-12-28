import { ModuleSkeleton } from "@/components/layout/module-skeleton";

export default function LoginPage() {
  return (
    <ModuleSkeleton
      route="/login"
      title="Đăng nhập Hệ thống & Bảo mật Phiên (JWT + Rate Limit)"
      subtitle="Màn hình đăng nhập phân quyền cho CUSTOMER, STAFF và ADMIN, tích hợp chống tấn công brute-force (Rate Limit) và ghi SecurityLog."
      filePath="src/app/login/page.tsx"
      owners={[
        {
          role: "SV1",
          task: "Viết API POST /api/auth/login, /logout, /me: kiểm tra bcryptjs, ký JWT HttpOnly SameSite=Strict, chặn 429 khi sai liên tiếp và ghi LOGIN_FAILED / RATE_LIMIT_EXCEEDED vào SecurityLog.",
        },
        {
          role: "SV2",
          task: "Dựng form đăng nhập Responsive, hiển thị thông báo lỗi rõ ràng, nút đăng nhập nhanh tài khoản Demo (Admin / Staff / Customer) phục vụ thuyết trình.",
        },
      ]}
      requirements={[
        "Validate email/password bằng Zod, so khớp mật khẩu băm bcryptjs.",
        "Trả cookie JWT HttpOnly an toàn (phân biệt 3 role: CUSTOMER, STAFF, ADMIN).",
        "Kích hoạt Rate Limit (VD: sai quá 5 lần trả HTTP 429 và ghi SecurityLog).",
      ]}
      apis={[
        {
          method: "POST",
          endpoint: "/api/auth/login",
          note: "Xác thực user, đặt cookie JWT và trả thông tin role.",
        },
        {
          method: "GET",
          endpoint: "/api/auth/me",
          note: "Lấy thông tin phiên đăng nhập hiện tại.",
        },
        {
          method: "POST",
          endpoint: "/api/auth/logout",
          note: "Xóa cookie phiên đăng nhập.",
        },
      ]}
      resources={[
        "bcryptjs + jsonwebtoken + zod",
        "@upstash/ratelimit + @upstash/redis",
      ]}
      wireframeBlocks={[
        {
          title: "Form Đăng nhập (Center Card)",
          description: "Email, Mật khẩu, nút Đăng nhập, link sang /register và bảng tài khoản Demo (admin@techforge.vn / staff@techforge.vn / customer@techforge.vn).",
          span: "full",
        },
      ]}
      prevLink={{ href: "/", label: "Bảng điều phối" }}
      nextLink={{ href: "/register", label: "Trang Đăng ký" }}
    />
  );
}
