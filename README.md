# Giới thiệu

Đồ án cuối kỳ môn Thương mại Điện tử — **Đề tài A-3: TechForge PC** (*Website TMĐT Linh kiện PC & Thiết bị Công nghệ tích hợp công cụ Build PC tự động*).  
Ứng dụng Full-stack **Next.js 16 (App Router, TypeScript)** kết nối **MySQL 8.0 (Prisma ORM 7 + `@prisma/adapter-mariadb`)** tích hợp kiểm tra tương thích phần cứng thời gian thực, **AI Advisor**, xuất báo giá **PDF Tiếng Việt ký số RSA-2048 / SHA-256 + mã QR**, **Checkout bản đồ Leaflet/OSM + VNPay Sandbox + Trả góp**, **Email Resend**, và **Admin BI Dashboard (Apache ECharts)**.

> **Ghi chú nhánh:** Nhánh `main` chứa khung xương dự án chuẩn hóa (MySQL 8.0 + Prisma 7 + cấu trúc thư mục + assets) để các thành viên tách nhánh phát triển; nhánh [`develop`](../../tree/develop) dùng để thử nghiệm.

---

## 👥 Thành viên nhóm & Phân công công việc

| Thành viên | Vai trò | Nhiệm vụ chính |
| :---: | :--- | :--- |
| **SV1** | Backend, Services & Security | Thiết kế & kết nối CSDL MySQL, API hệ thống, thuật toán tương thích, tích hợp VNPay Sandbox / PDF ký số + QR / bản đồ, bảo mật & phân quyền RBAC |
| **SV2** | Frontend & Digital Marketing | Giao diện cửa hàng & Build PC Studio, tối ưu SEO kỹ thuật & Schema Markup, hệ thống tracking sự kiện + UTM, chia sẻ cấu hình & Remarketing/Email |
| **SV3** | Data & Interactive Dashboard | Dữ liệu mẫu chuẩn mực (50–100 SP, 200–500 giao dịch), truy vấn tổng hợp phân tích, Interactive Analytics Dashboard (ECharts), phễu chuyển đổi & giám sát `SecurityLog` |

---

## 🛠 Công nghệ sử dụng

- **Frontend & Backend:** Next.js 16 (App Router, Turbopack, TypeScript), Tailwind CSS v4, Framer Motion, Zod.
- **Cơ sở dữ liệu & ORM:** MySQL 8.0 + Prisma ORM 7 (`@prisma/adapter-mariadb`, 12 bảng chuẩn hóa).
- **Bảo mật & Chống lạm dụng:** `bcryptjs`, `jsonwebtoken`, Upstash Redis Rate Limiter, RBAC (`CUSTOMER` / `STAFF` / `ADMIN`), `SecurityLog`.
- **Tính năng chuyên biệt:** Apache ECharts (`echarts`), `pdf-lib` + `@pdf-lib/fontkit` + `qrcode` (RSA-2048 / SHA-256), VNPay Sandbox (`HMAC-SHA512`), Leaflet + OpenStreetMap, Resend + React Email.

---

## 📁 Cấu trúc thư mục chính

```text
├── database/
│   ├── schema.sql           # DDL 12 bảng MySQL 8.0 + 4 SQL Views cho MySQL Workbench
│   └── workbench_queries.sql# Các câu truy vấn SELECT mẫu chạy nhanh trong Workbench
├── docs/
│   └── PROJECT_CONTEXT.md   # Tài liệu kiến trúc & quy ước API chuẩn hóa
├── prisma/
│   ├── schema.prisma        # Định nghĩa 12 bảng MySQL 8.0 chuẩn hóa
│   └── seed/                # Dữ liệu mẫu (50–100 SP, 200–500 giao dịch, EventLog & SecurityLog)
├── public/
│   ├── fonts/               # Font Unicode Roboto hỗ trợ Tiếng Việt cho PDF
│   └── images/products/     # Ảnh chụp studio phần cứng cho 8 danh mục
└── src/
    ├── app/
    │   ├── (store)/         # Giao diện cửa hàng, Build PC Studio, Cart, Checkout, Verify Quote
    │   ├── admin/           # Khu vực quản trị & Admin BI Dashboard
    │   └── api/             # REST API chuẩn hóa { success, data, error } + /api/health
    ├── components/          # UI components (store, build-pc, checkout, map, emails, dashboard)
    └── lib/                 # Prisma singleton (MySQL), compatibility, api-response & contracts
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

### Bước 1: Tải mã nguồn, tách nhánh & cài đặt thư viện
```powershell
git clone https://github.com/24110180-create/Nhom08_Website-TMDT-Linh-Kien-PC-TechForge.git
cd Nhom08_Website-TMDT-Linh-Kien-PC-TechForge
git checkout -b feat/ten-nhiem-vu   # Mỗi thành viên tách nhánh riêng từ main
npm install
```

### Bước 2: Cấu hình biến môi trường (`.env`)
1. Sao chép file mẫu `.env.example` thành `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Cập nhật `DATABASE_URL` trỏ tới **MySQL 8.0** của bạn (`mysql://root:matkhau@localhost:3306/techforge_pc`). Các khóa tùy chọn như `GEMINI_API_KEY`, `VNPAY_TMN_CODE`, `RESEND_API_KEY`, `UPSTASH_REDIS_*` đều có chế độ **Demo/Fallback** nếu chưa cấu hình.

### Bước 3: Khởi tạo Cơ sở dữ liệu (chọn 1 trong 2 cách) & sinh Prisma Client
- **Cách 1 (Dùng MySQL Workbench):** mở file `database/schema.sql` trong MySQL Workbench → nhấn **Execute** (biểu tượng tia sét) để tạo database `techforge_pc`, 12 bảng và 4 SQL Views (`v_products`, `v_orders`, `v_category_revenue`, `v_funnel_summary`). Khi cần xem nhanh dữ liệu, mở `database/workbench_queries.sql`.
- **Cách 2 (Dùng Prisma CLI sau khi đã tạo DB trống `techforge_pc`):**
```powershell
npm run db:push
```
Sau đó sinh Prisma Client:
```powershell
npm run db:generate
```

### Bước 4: Khởi chạy ứng dụng & kiểm tra kết nối
```powershell
npm run dev
```
Mở `http://localhost:3000/api/health` để xác nhận Next.js kết nối MySQL thành công.

---

## 🔀 Quy trình làm việc nhóm & lắp ráp code về `main`
- **Nhóm trưởng (khuyến nghị SV1):** chịu trách nhiệm review Pull Request và merge các nhánh về `main` (hoặc `integration`).
- **Thứ tự ghép nhánh chuẩn (tránh xung đột):**
  1. **SV1** merge trước (CSDL, API, Auth, Payment, PDF/QR, Security).
  2. **SV2** pull `main` mới nhất về nhánh mình, ghép giao diện vào API của SV1 & gắn tracking `EVENT_NAMES`/`UTM_SOURCES`, rồi merge lên `main`.
  3. **SV3** pull `main` mới nhất, chạy seed dữ liệu chuẩn (50–100 SP, 200–500 giao dịch), hoàn thiện `/api/analytics` và `/admin/dashboard`, rồi merge lên `main`.
*(Nếu dùng PowerShell trên Windows bị chặn chạy script `.ps1`, hãy dùng Command Prompt `cmd`, Git Bash, hoặc chạy `npm.cmd` / `npx.cmd`.)*
