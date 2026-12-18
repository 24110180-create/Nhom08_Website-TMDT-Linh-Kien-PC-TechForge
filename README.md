# Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge

Đồ án cuối kỳ môn Thương mại Điện tử — **Đề tài A-3: TechForge PC** (*Website TMĐT Linh kiện PC & Thiết bị Công nghệ tích hợp công cụ Build PC tự động*).  
Ứng dụng Full-stack **Next.js 16 (App Router, TypeScript)** kết nối **PostgreSQL (Supabase / Prisma ORM 7)** tích hợp kiểm tra tương thích phần cứng thời gian thực, **AI Advisor**, xuất báo giá **PDF Tiếng Việt ký số RSA-2048 / SHA-256 + mã QR**, **Checkout bản đồ Leaflet/OSM + VNPay Sandbox + Trả góp**, **Email Resend**, và **Admin BI Dashboard (Apache ECharts)**.

> **Ghi chú nhánh phát triển:** Mã nguồn hoàn chỉnh đang được phát triển tại nhánh [`develop`](../../tree/develop).

---

## 👥 Thành viên nhóm & Phân công công việc

| STT | Họ và tên | MSSV | Vai trò | Module & Nghiệp vụ phụ trách |
| :---: | :--- | :---: | :---: | :--- |
| 1 | **Lê Anh Duy** | `24110180` | Trưởng nhóm (SV1) | Kiến trúc hệ thống & CSDL (12 bảng PostgreSQL), Auth/RBAC (JWT `HttpOnly`, Rate Limit, CSRF/XSS), Storefront (`/`, `/products`, `/cart`), Checkout bản đồ Leaflet/OSM & Email Resend |
| 2 | **[Thành viên 2 — Điền họ tên]** | `[MSSV]` | Thành viên (SV2) | Build PC Studio (`/build-pc`, `/build-pc/[shareCode]`), thuật toán kiểm tra tương thích & `autoBuildByBudget`, AI Advisor (`/api/ai-advisor`), Báo giá PDF ký số RSA/SHA-256 + QR (`/verify-quote`), Thanh toán VNPay Sandbox |
| 3 | **[Thành viên 3 — Điền họ tên]** | `[MSSV]` | Thành viên (SV3) | Event Tracking phễu chuyển đổi (`EventLog`), Remarketing theo phân khúc, Admin BI Dashboard (`/admin/dashboard` với 5 biểu đồ Apache ECharts, Cross-filtering, Drill-down SKU) & Giám sát An toàn Vận hành (`SecurityLog`) |

---

## 🛠 Công nghệ sử dụng

- **Frontend & Backend:** Next.js 16 (App Router, Turbopack, TypeScript), Tailwind CSS v4, `shadcn/ui`, Framer Motion, Zod.
- **Cơ sở dữ liệu & ORM:** PostgreSQL / Supabase + Prisma ORM 7 (`@prisma/adapter-pg`, 12 bảng chuẩn hóa).
- **Bảo mật & Chống lạm dụng:** `bcryptjs`, `jsonwebtoken`, Upstash Redis Rate Limiter (fallback in-memory), RBAC (`CUSTOMER` / `STAFF` / `ADMIN`), `SecurityLog`.
- **Tính năng chuyên biệt:** Apache ECharts (`echarts`), `pdf-lib` + `@pdf-lib/fontkit` + `qrcode` (RSA-2048 / SHA-256), VNPay Sandbox (`HMAC-SHA512`), Leaflet + OpenStreetMap (Haversine), Resend + React Email, Gemini API.

---

## 📁 Cấu trúc thư mục chính

```text
├── docs/
│   ├── PROJECT_CONTEXT.md   # Tài liệu kiến trúc & quy ước API chuẩn hóa
│   └── GUIDE.md             # Hướng dẫn kịch bản demo đầu-cuối & deploy Vercel
├── prisma/
│   ├── schema.prisma        # Định nghĩa 12 bảng PostgreSQL chuẩn hóa
│   └── seed/seed.ts         # Dữ liệu mẫu (43 users, 64 SP, 400 đơn, 5.020 events, 90 security logs)
├── public/
│   ├── fonts/               # Font Unicode Roboto hỗ trợ Tiếng Việt cho PDF
│   └── images/products/     # Ảnh chụp studio phần cứng cho 8 danh mục
├── scripts/
│   └── verify-system.ts     # Bộ kiểm thử tự động Chương 7 (12 ca test + độ trễ API)
└── src/
    ├── app/
    │   ├── (store)/         # Giao diện cửa hàng, Build PC Studio, Cart, Checkout, Verify Quote
    │   ├── admin/           # Khu vực quản trị & Admin BI Dashboard
    │   └── api/             # REST API chuẩn hóa { success, data, error }
    ├── components/          # UI components (shadcn/ui, ECharts, Leaflet Map, Emails)
    ├── lib/                 # Prisma singleton, compatibility, auto-build, vnpay, signature, tracker
    └── proxy.ts             # Bảo vệ RBAC cho /admin/* và /api/analytics/*
```

---

## 🔑 Tài khoản đăng nhập Demo (App Login Demo)

Khi chạy ứng dụng, sử dụng các tài khoản dưới đây tại màn hình **Đăng nhập (`/login`)** để kiểm thử phân quyền theo từng vai trò:

| Email đăng nhập | Mật khẩu | Họ và tên | Vai trò (Role) | Chức năng được phép sử dụng |
| :---: | :---: | :--- | :---: | :--- |
| `admin@techforge.vn` | `123456` | Lê Anh Duy (Admin) | **ADMIN** | Toàn quyền hệ thống: Storefront, Build PC, truy cập **Admin BI Dashboard (`/admin/dashboard`)**, `/api/analytics/*` & Giám sát `SecurityLog` |
| `staff@techforge.vn` | `123456` | Nguyễn Minh Tuấn | **STAFF** | Duyệt sản phẩm, Build PC, báo giá PDF và xử lý khu vực quản lý sản phẩm/đơn hàng (`/admin/products`, `/admin/orders`) |
| `customer@techforge.vn` | `123456` | Trần Quốc Bảo | **CUSTOMER** | Mua hàng, Build PC Studio, AI Advisor, chia sẻ cấu hình, xuất & xác thực báo giá PDF, Checkout bản đồ & VNPay |

---

## 🚀 Cách cài đặt và chạy chương trình

### Bước 1: Tải mã nguồn & Cài đặt thư viện
```powershell
git clone https://github.com/24110180-create/Nhom08_Website-TMDT-Linh-Kien-PC-TechForge.git
cd Nhom08_Website-TMDT-Linh-Kien-PC-TechForge
git checkout develop
npm install
```

### Bước 2: Cấu hình biến môi trường (`.env`)
1. Sao chép file mẫu `.env.example` thành `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Cập nhật `DATABASE_URL` trỏ tới **Supabase PostgreSQL** (hoặc chạy Postgres cục bộ bằng `npx prisma dev`). Các khóa tùy chọn như `GEMINI_API_KEY`, `VNPAY_TMN_CODE`, `RESEND_API_KEY`, `UPSTASH_REDIS_*` đều có chế độ **Demo/Fallback** an toàn nếu chưa cấu hình.

### Bước 3: Đồng bộ Cơ sở dữ liệu & Nạp dữ liệu mẫu
```powershell
npx prisma db push
npx prisma generate
npx tsx prisma/seed/seed.ts
```

### Bước 4: Khởi chạy ứng dụng & Kiểm thử
```powershell
# Chạy kiểm thử tự động (12 ca test Build PC, PDF RSA, RBAC, VNPay & độ trễ API)
npm run verify

# Khởi chạy server phát triển tại http://localhost:3000
npm run dev
```
*(Nếu dùng PowerShell trên Windows bị chặn chạy script `.ps1`, hãy dùng Command Prompt `cmd`, Git Bash, hoặc chạy `npm.cmd` / `npx.cmd`.)*
