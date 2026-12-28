# Giới thiệu

Đồ án cuối kỳ môn Thương mại Điện tử — **Đề tài A-3: TechForge PC** (*Website TMĐT Linh kiện PC & Thiết bị Công nghệ tích hợp công cụ Build PC tự động*).  
Ứng dụng Full-stack **Next.js 16 (App Router, TypeScript)** kết nối **MySQL 8.0 (Prisma ORM 7 + `@prisma/adapter-mariadb`)** tích hợp kiểm tra tương thích phần cứng thời gian thực, **AI Advisor**, xuất báo giá **PDF Tiếng Việt ký số RSA-2048 / SHA-256 + mã QR**, **Checkout bản đồ Leaflet/OSM + VNPay Sandbox + Trả góp**, **Email Resend**, và **Admin BI Dashboard (Apache ECharts)**.

> **Ghi chú nhánh:** Nhánh `main` chứa khung xương dự án chuẩn hóa (MySQL 8.0 + Prisma 7 + cấu trúc thư mục + assets) để các thành viên tách nhánh phát triển; nhánh [`develop`](../../tree/develop) dùng để thử nghiệm.

---

## 👥 Thành viên nhóm & Phân công công việc

| Vai trò | Nhiệm vụ chính (theo khung đề tài) | Phần phụ trách cụ thể cần hoàn thiện từ khung `main` | File / Thư mục liên quan trên `main` |
| :---: | :--- | :--- | :--- |
| **SV1**<br>*(Backend, Services & Security)* | • Thiết kế CSDL<br>• API hệ thống<br>• Cổng thanh toán & dịch vụ TMĐT (QR, bản đồ, chữ ký số)<br>• Bảo mật & phân quyền | • Vận hành CSDL MySQL 8.0 (12 bảng) & kết nối Prisma; trả JSON chuẩn qua `api-response.ts`<br>• API lõi: đăng ký/đăng nhập (`auth`), tìm kiếm & lọc SP (`products`), đặt hàng (`orders`), lưu/tải Build PC (`build-pc`), thuật toán tương thích (`CPU–Mainboard–RAM–PSU`) & gợi ý cấu hình (`ai-advisor`)<br>• Dịch vụ TMĐT: **VNPay Sandbox** (HMAC-SHA512) + API **trả góp**, **xuất báo giá PDF ký số RSA + mã QR** + xác thực `/api/build-pc/quotation/verify`, **bản đồ Leaflet/OSM** tính khoảng cách & phí ship, gửi email (`email`)<br>• Bảo mật: mã hóa `bcryptjs`, JWT `HttpOnly`, phân quyền RBAC (`CUSTOMER`/`STAFF`/`ADMIN`), Rate Limiting, chống SQLi/XSS/CSRF & ghi `SecurityLog` | • `database/schema.sql`, `prisma/schema.prisma`, `prisma7.config.ts`<br>• `src/lib/prisma.ts`, `src/lib/compatibility.ts`, `src/lib/api-response.ts`, `src/lib/contracts.ts`<br>• `src/app/api/auth/`, `products/`, `orders/`, `build-pc/`, `ai-advisor/`, `payment/`, `email/`, `health/`<br>• `public/fonts/` *(font PDF)* |
| **SV2**<br>*(Frontend & Digital Marketing)* | • Giao diện UI/UX<br>• Tối ưu SEO kỹ thuật<br>• Tracking sự kiện & UTM<br>• Công cụ khuyến mãi / Email / Affiliate | • Thay thế các trang khung chờ bằng UI thật (Responsive): Trang chủ, Danh mục & Chi tiết SP, **Build PC Studio**, Cấu hình chia sẻ, Giỏ hàng, Checkout (bản đồ + trả góp + VNPay), Xác thực báo giá, Đăng nhập/Đăng ký<br>• **Technical & On-page SEO**: Meta Title/Description, Open Graph, `robots.ts`, `sitemap.ts` (bổ sung slug động), **Schema Markup JSON-LD** (`Product`, `AggregateRating`, `BreadcrumbList`) & đo **Google Lighthouse**<br>• **Tracking sự kiện**: ghi nhận `EVENT_NAMES` (`page_view`, `product_view`, `build_pc_start/complete`, `add_to_cart`, `begin_checkout`, `purchase`) + lưu `UTM_SOURCES` xuyên phiên<br>• **Tiếp thị số**: **link chia sẻ cấu hình PC (`User-generated traffic`)** gắn UTM, **banner/voucher Remarketing** theo phân khúc & **Email HTML** chăm sóc khách hàng | • `src/app/page.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts`<br>• `src/app/(store)/products/`, `build-pc/`, `cart/`, `checkout/`, `verify-quote/`<br>• `src/app/login/`, `src/app/register/`<br>• `src/components/store/`, `build-pc/`, `checkout/`, `map/`, `emails/`, `ui/`<br>• `src/app/api/events/` *(phía gửi log)*<br>• `public/images/products/` |
| **SV3**<br>*(Data & Interactive Dashboard)* | • Pipeline tổng hợp dữ liệu (ETL/truy vấn phân tích)<br>• Interactive Analytics Dashboard<br>• Phân tích phễu chuyển đổi<br>• Giám sát an toàn hệ thống | • Tạo dữ liệu mẫu chuẩn mực (`prisma/seed/`): **50–100 sản phẩm** và **200–500 giao dịch** trải dài **3–6 tháng**, kèm `EventLog` & `SecurityLog` (và kiểm tra qua `database/workbench_queries.sql`)<br>• API tổng hợp dữ liệu (`/api/analytics`, `/api/analytics/drilldown`): doanh thu, giá vốn, lợi nhuận gộp, cặp linh kiện mua kèm & chuỗi thời gian UTM<br>• **Interactive BI Dashboard** (`/admin/dashboard`) bằng Apache ECharts với 4–5 biểu đồ: **Biểu đồ mạng (`Network`/`Sankey`/`Chord`) cặp linh kiện hay mua kèm**, **Biên lợi nhuận danh mục**, **Phễu chuyển đổi Build PC**, **Chuỗi thời gian UTM**; hỗ trợ bộ lọc động, **Cross-filtering & Drill-down**<br>• Khu vực **giám sát an toàn vận hành** (`SecurityLog`) & giao diện quản trị `/admin/products`, `/admin/orders` | • `prisma/seed/`, `database/workbench_queries.sql`<br>• `src/app/api/events/` *(phía lưu/tổng hợp)*, `src/app/api/analytics/`<br>• `src/app/admin/dashboard/`, `products/`, `orders/`<br>• `src/components/dashboard/` |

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
│   ├── GUIDE.md             # Hướng dẫn chi tiết cho từng thành viên (SV1/SV2/SV3), cài đặt & ghép nhánh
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

> 📖 **Hướng dẫn chi tiết cho từng thành viên (SV1, SV2, SV3), cài đặt MySQL Workbench, quy trình ghép nhánh và phân công 8 chương báo cáo:** xem tại [docs/GUIDE.md](docs/GUIDE.md).

---

## 🔀 Quy trình làm việc nhóm & lắp ráp code về `main`
- **Nhóm trưởng (khuyến nghị SV1):** chịu trách nhiệm review Pull Request và merge các nhánh về `main` (hoặc `integration`).
- **Thứ tự ghép nhánh chuẩn (tránh xung đột):**
  1. **SV1** merge trước (CSDL, API, Auth, Payment, PDF/QR, Security).
  2. **SV2** pull `main` mới nhất về nhánh mình, ghép giao diện vào API của SV1 & gắn tracking `EVENT_NAMES`/`UTM_SOURCES`, rồi merge lên `main`.
  3. **SV3** pull `main` mới nhất, chạy seed dữ liệu chuẩn (50–100 SP, 200–500 giao dịch), hoàn thiện `/api/analytics` và `/admin/dashboard`, rồi merge lên `main`.
*(Nếu dùng PowerShell trên Windows bị chặn chạy script `.ps1`, hãy dùng Command Prompt `cmd`, Git Bash, hoặc chạy `npm.cmd` / `npx.cmd`.)*
