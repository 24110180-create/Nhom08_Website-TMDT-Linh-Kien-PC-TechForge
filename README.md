# TechForge PC — Website TMĐT Linh kiện PC tích hợp Build PC Tự động

Đồ án cuối kỳ môn Thương mại Điện tử (**ECOM430984**) — **Đề tài A-3: TechForge PC** (*Website TMĐT Linh kiện PC & Thiết bị Công nghệ tích hợp công cụ Build PC tự động*).

> [!IMPORTANT]
> **Phân công mới (chuẩn 100% theo bản hoàn chỉnh trên nhánh `AnhDuy` commit `22c1ea1`):**  
> Toàn bộ tài liệu phân công và hướng dẫn từng bước dưới đây được cập nhật lại để 3 thành viên phát triển trên nhánh `main` đạt **đầy đủ 100% tính năng, 17 nhóm / 19 bảng CSDL, 56 route, 75/75 ảnh sản phẩm riêng biệt, giao diện Glassmorphism Auth + HACOM flyout menu + GearVN `Mua ngay` + BI Dashboard (ECharts + Leaflet)** giống hệt nhánh `AnhDuy`.  
> **Hướng dẫn chi tiết từ A–Z cho từng SV:** xem [docs/GUIDE.md](docs/GUIDE.md).

---

## 👥 Bảng Phân công 3 Thành viên (Khớp 100% nhánh `AnhDuy`)

| Thành viên | Nhánh Git đề xuất | Trách nhiệm chính | Mục tiêu bàn giao cụ thể | File / Thư mục sở hữu (tránh xung đột) |
| :---: | :---: | :--- | :--- | :--- |
| **SV1**<br>*(Database, Backend API, Bảo mật & 3 Dịch vụ TMĐT)* | `feat/sv1-backend` | • Thiết kế & migrate CSDL MySQL 8.0 (**17 nhóm logic / 19 bảng InnoDB**)<br>• Auth JWT `HttpOnly` + RBAC 3 Role + Audit Log<br>• Toàn bộ API lõi, Build PC 4 luật, Checkout transaction<br>• **3 dịch vụ TMĐT**: VNPay/VietQR/Trả góp, PDF + QR ký số HMAC-SHA256, Email Cron Abandoned Cart | • `prisma/schema.prisma`, `prisma/schema_workbench.sql`, migration init<br>• Đăng ký/đăng nhập chống brute-force (`failed_login_attempts`, `locked_until`), khóa quyền `401`/`403` bằng `src/proxy.ts`<br>• Thuật toán Build PC 4 quy tắc + 4 preset (`office`, `gaming1080`, `creator2k`, `hiend4k`)<br>• **VNPay Sandbox** (`HMAC-SHA512` + Simulator) + **VietQR động** + **Trả góp 3/6/9/12 tháng**<br>• **PDF tiếng Việt** (`pdf-lib` + `Roboto` + `qrcode`) ký **SHA-256 + HMAC-SHA256** + API verify<br>• API quản trị `/api/admin/operations/*`, `/api/admin/{users,campaigns,vouchers,flash-sales,audit-logs}`, `/api/cron/abandoned-cart` | • `prisma/schema.prisma`, `prisma/schema_workbench.sql`, `prisma/migrations/`, `prisma7.config.ts`<br>• `src/proxy.ts`, `src/lib/{prisma,auth,security,audit,rate-limit,signature,compatibility,presets,vnpay,pdf-document,email,api-response,catalog,format,utils,specs-display}.ts`<br>• `src/app/api/auth/`, `categories/`, `products/`, `build-pc/`, `cart/`, `vouchers/`, `flash-sales/`, `campaigns/`, `orders/`, `payments/`, `documents/`, `tracking/`, `cron/`, `health/`<br>• `src/app/api/admin/operations/`, `src/app/api/admin/{users,campaigns,vouchers,flash-sales,audit-logs}/`<br>• `public/fonts/` (`Roboto-Regular.ttf`, `Roboto-Bold.ttf`) |
| **SV2**<br>*(Frontend UI/UX, Auth Glassmorphism, Build PC, Checkout, Marketing & SEO)* | `feat/sv2-frontend` | • Design System **`Inter` + `max-w-[1600px]`** tràn màn hình<br>• Bộ ảnh **75/75 SP riêng biệt + 6 banner** tối ưu nhẹ<br>• Toàn bộ giao diện khách hàng (Home, Catalog, Detail, Build PC, Cart, Checkout, Account, Campaign, Verify, Login/Register)<br>• Live Tracking, SEO kỹ thuật & JSON-LD | • **`layout.tsx` (`Inter`, `latin` + `vietnamese`)** + `globals.css` (`--font-mono` ánh xạ về `Inter` + `tabular-nums`, `@keyframes flyoutIn`)<br>• **Navbar + Mobile Drawer** (tách khỏi `<header backdrop-blur>` để không bị kẹp, `allowedDevOrigins` LAN)<br>• **Hero Bento Grid** khóa cao **`lg:h-[476px] xl:h-[488px]`** + **Sidebar trắng tối giản kiểu HACOM/Hoàng Hà PC có Mega-Flyout xổ ngang** (lấy 4 SP thật từ `/api/products`) + Banner **Full bộ PC** (`100 KB`)<br>• **11 hàng trượt ngang (`CategoryProductRow`)** hiển thị trọn bộ 75 SP + nút **`Mua ngay`** thanh toán thẳng kiểu GearVN + Stepper 3 bước<br>• **`/build-pc` Studio** (thanh đo PSU đa màu, 4 preset, Slide-over Drawer ưu tiên món tương thích, `localStorage` draft, link `/build-pc/[shareCode]`)<br>• **`/checkout`** tích hợp **Leaflet + OSM** tính phí ship theo km, VNPay/VietQR/Trả góp/COD<br>• **`/login` & `/register` Glassmorphism** kính mờ `backdrop-blur-2xl` (nền PC Gaming / bàn phím cơ RGB + 3 nút Demo kính mờ)<br>• **`/account`** 4 tab, **`/campaign/[slug]`**, **`/verify-document`** (alias `/verify-quote`), **`TrackingProvider`**, **`robots.ts`**, **`sitemap.ts`**, JSON-LD (`Product`, `AggregateRating`, `BreadcrumbList`)<br>• `scripts/fetch-real-images.ts` + nén ảnh > 300 KB + `public/images/MANIFEST.json` (75/75 MD5 duy nhất) | • `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts`<br>• `src/app/login/page.tsx`, `src/app/register/page.tsx`, `src/app/account/page.tsx`<br>• `src/app/(store)/{products,build-pc,cart,checkout,campaign,verify-document,verify-quote}/`<br>• `src/components/layout/`, `home/`, `store/`, `build-pc/`, `checkout/`, `map/`, `account/`, `documents/`, `emails/`, `providers/`, `shared/`, `ui/`<br>• `public/images/` (`products/`, `banners/`, `MANIFEST.json`)<br>• `scripts/fetch-real-images.ts` |
| **SV3**<br>*(Seed Data, Staff Ops Console, Admin BI Dashboard & Tài liệu Báo cáo)* | `feat/sv3-data-bi` | • Seed dữ liệu chuẩn mực idempotent<br>• **7 API BI Analytics** (chỉ `ADMIN`, chặn `STAFF`/`CUSTOMER` `403`)<br>• **Cổng vận hành Staff** (`/admin/operations`) & **Executive BI Dashboard Admin** (`/admin/dashboard`)<br>• Tài liệu kiến trúc & Báo cáo 8 chương + kịch bản Demo | • **`prisma/seed.ts` idempotent**: 15 users (3 Demo), 11 danh mục, **75 SP** (75 ảnh riêng, `cost_price` = 75–88% giá bán), 24 builds, **380 đơn hàng** (~5.5 tháng), 2,129 order items, 130 reviews, 3 campaigns, 5 vouchers, 1 flash sale (8 SP), 20 chứng từ ký số, 22 email logs, 1,883 event logs, 25 audit logs (có mẫu click-fraud `>20 page_view/phút` & user bị khóa)<br>• **`/api/admin/bi/`**: `overview`, `network` (cặp mua kèm), `profit` (biên lợi nhuận), `funnel` (phễu UTM), `timeseries-geo`, `security`, `data-summary` (19 bảng)<br>• **`/admin/operations`** (`STAFF` + `ADMIN`, ẩn `costPrice` với `STAFF`, ẩn BI/Users/Settings)<br>• **`/admin/dashboard`** (`ADMIN` only): Global Filter Bar, 4 KPI, **5 biểu đồ ECharts** (`ssr: false`), **Bản đồ đơn hàng VN (`Leaflet`, `ssr: false`)**, Security Ops, tab User/Role, tab Marketing (UTM Builder, Voucher, nút chạy Abandoned Cart Cron ngay), tab Data Summary 19 bảng<br>• Viết `docs/ARCHITECTURE_STEP1.md`, `docs/TECHNICAL_REPORT_NOTES.md`, điều phối báo cáo ≥ 40 trang IEEE + Video demo HD | • `prisma/seed.ts`<br>• `src/app/api/admin/bi/{overview,network,profit,funnel,timeseries-geo,security,data-summary}/route.ts`<br>• `src/app/admin/operations/page.tsx`, `src/app/admin/dashboard/page.tsx`<br>• `src/components/admin/{operations-console,bi-dashboard-client,echarts-box,vietnam-geo-map}.tsx`<br>• `docs/ARCHITECTURE_STEP1.md`, `docs/TECHNICAL_REPORT_NOTES.md` |

---

## 🛠 Stack Công nghệ Chuẩn (Khớp `AnhDuy`)

- **Core:** Next.js `16.5.3` (App Router, Turbopack, Cache Components), React `19.3.1`, TypeScript `5`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), Font **`Inter`** (Vietnamese + `tabular-nums`), `lucide-react`, `sonner`, `zod` `4.6.7`.
- **Database & ORM:** MySQL `8.0` (`InnoDB`, `utf8mb4_unicode_ci`) + Prisma ORM `7.10.1` + `@prisma/adapter-mariadb` + `mariadb` (`17` nhóm logic / **`19` bảng vật lý**).
- **Bảo mật:** `bcryptjs`, `jsonwebtoken` (Cookie `HttpOnly`, `SameSite=Lax`, tự nhận diện HTTPS/HTTP), `@upstash/ratelimit` (có fallback in-memory), RBAC qua `src/proxy.ts` + API guard.
- **Biểu đồ, Bản đồ, PDF & Email:** `echarts` `6.1.0` (`next/dynamic` `ssr: false`), `leaflet` `1.9.4` + `react-leaflet` `5.0.0` (`ssr: false`), `pdf-lib` + `@pdf-lib/fontkit` + `qrcode` (SHA-256 + HMAC-SHA256), `resend` + `@react-email/components` (fallback `MOCKED` ghi `email_logs`).
- *(Không cài các gói thừa như `framer-motion`, `shadcn` CLI, `tw-animate-css` để `node_modules` gọn nhẹ.)*

---

## 🔑 Tài khoản Demo (mật khẩu chung: `123456`)

| Email | Mật khẩu | Vai trò | Trang điều hướng sau đăng nhập |
| :---: | :---: | :---: | :--- |
| `admin@pcstore.vn` | `123456` | **ADMIN** | `/admin/dashboard` (toàn quyền + BI Dashboard + Marketing + User/Role) |
| `staff@pcstore.vn` | `123456` | **STAFF** | `/admin/operations` (kho, đơn hàng, sửa thông số SP — **bị chặn `403`** ở BI/Users) |
| `customer@pcstore.vn` | `123456` | **CUSTOMER** | `/account` (hồ sơ, đơn hàng, cấu hình đã lưu, kho voucher, đánh giá đã mua) |

---

## 🚀 Cài đặt & Chạy Dự án (Windows PowerShell 5.1)

```powershell
# 1. Clone từ nhánh main và tách nhánh riêng cho từng SV
git clone https://github.com/24110180-create/Nhom08_Website-TMDT-Linh-Kien-PC-TechForge.git
cd Nhom08_Website-TMDT-Linh-Kien-PC-TechForge
git checkout -b feat/sv1-backend   # (hoặc feat/sv2-frontend / feat/sv3-data-bi)

# 2. Cài thư viện (dùng npm.cmd nếu PowerShell chặn .ps1)
npm.cmd install

# 3. Tạo file .env (lưu ý: ký tự @ trong mật khẩu MySQL phải mã hóa thành %40)
Copy-Item .env.example .env
# Sửa DATABASE_URL="mysql://root:<mat-khau-url-encoded>@localhost:3306/techforge_pc"

# 4. Sinh Prisma Client, đẩy schema (hoặc chạy prisma/schema_workbench.sql trong MySQL Workbench) & seed
npm.cmd run db:generate
npm.cmd run db:migrate     # hoặc db:push
npm.cmd run db:seed

# 5. Chạy dev server (thêm -H 0.0.0.0 nếu muốn mở từ điện thoại cùng Wi-Fi)
npm.cmd run dev
```

Mở `http://localhost:3000` (hoặc kiểm tra DB qua `http://localhost:3000/api/health`).

---

## 🔀 Thứ tự Merge về `main` (3 Đợt — Không xung đột)

1. **Đợt 1 — SV1 merge trước:** CSDL 19 bảng + Auth/RBAC + `src/lib/*` + toàn bộ API lõi & 3 dịch vụ TMĐT.
2. **Đợt 2 — SV2 pull `main`, hoàn thiện & merge:** Toàn bộ giao diện, `Inter`, `max-w-[1600px]`, Mega-Flyout, 75/75 ảnh riêng, Glassmorphism Auth, Build PC, Checkout Leaflet, SEO & Tracking.
3. **Đợt 3 — SV3 pull `main`, hoàn thiện & merge:** `prisma/seed.ts`, 7 API BI, `/admin/operations`, `/admin/dashboard`, `docs/ARCHITECTURE_STEP1.md` & `docs/TECHNICAL_REPORT_NOTES.md`.

**Kiểm tra bắt buộc trước khi mở PR:**
```powershell
npm.cmd run typecheck; if ($LASTEXITCODE -eq 0) { npm.cmd run lint }; if ($LASTEXITCODE -eq 0) { npm.cmd run build }
```

> 📖 **Đọc hướng dẫn kỹ thuật chi tiết từng file, từng API, từng quy tắc UI/UX và checklist nghiệm thu 100% khớp nhánh `AnhDuy`:** [docs/GUIDE.md](docs/GUIDE.md).
