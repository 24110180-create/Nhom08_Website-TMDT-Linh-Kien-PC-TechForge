# HƯỚNG DẪN CHI TIẾT PHÁT TRIỂN ĐỒ ÁN TECHFORGE PC (CHUẨN 100% NHÁNH `AnhDuy`)

> **Tài liệu nguồn chuẩn:** Đối chiếu trực tiếp từ bản hoàn thiện trên nhánh **`AnhDuy`** (commit **`22c1ea1`**, đạt **`56/56` route build pass**, **`0` lỗi typecheck/lint**, **`75/75` ảnh SP duy nhất**, **`19` bảng InnoDB MySQL 8.0**).  
> **Mục tiêu:** Cả 3 thành viên (**SV1**, **SV2**, **SV3**) tách nhánh từ **`main`** và làm đúng từng mục dưới đây sẽ tạo ra một website **giống 100% nhánh `AnhDuy`** từ CSDL, API, bảo mật, tiếp thị số, BI Dashboard cho tới UI/UX và hình ảnh.

---

## MỤC LỤC
1. [Tổng quan kiến trúc & Chuẩn chung cả nhóm](#1-tổng-quan-kiến-trúc--chuẩn-chung-cả-nhóm)
2. [Thiết lập môi trường & chạy local (Windows PowerShell 5.1)](#2-thiết-lập-môi-trường--chạy-local-windows-powershell-51)
3. [Ma trận phân chia 3 thành viên (Không đè file)](#3-ma-trận-phân-chia-3-thành-viên-không-đè-file)
4. [Hướng dẫn chi tiết SV1 — CSDL, Backend API, Bảo mật & 3 Dịch vụ TMĐT](#4-hướng-dẫn-chi-tiết-sv1--csdl-backend-api-bảo-mật--3-dịch-vụ-tmđt)
5. [Hướng dẫn chi tiết SV2 — UI/UX, Ảnh 75/75, Build PC, Checkout, Auth Glassmorphism, Marketing & SEO](#5-hướng-dẫn-chi-tiết-sv2--uiux-ảnh-7575-build-pc-checkout-auth-glassmorphism-marketing--seo)
6. [Hướng dẫn chi tiết SV3 — Seed Data, Staff Ops, Admin BI Dashboard & Tài liệu Báo cáo](#6-hướng-dẫn-chi-tiết-sv3--seed-data-staff-ops-admin-bi-dashboard--tài-liệu-báo-cáo)
7. [Danh sách đầy đủ 56 Routes / API Endpoints cần đạt](#7-danh-sách-đầy-đủ-56-routes--api-endpoints-cần-đạt)
8. [Quy trình Git, Commit tiếng Việt & Ghép code 3 đợt về `main`](#8-quy-trình-git-commit-tiếng-việt--ghép-code-3-đợt-về-main)
9. [Checklist Nghiệm thu 100% Khớp `AnhDuy`](#9-checklist-nghiệm-thu-100-khớp-anhduy)

---

## 1. Tổng quan kiến trúc & Chuẩn chung cả nhóm

### 1.1 Tech Stack chính thức (bám đúng `package.json` trên `AnhDuy`)
- **Framework:** Next.js `16.5.3` (App Router, Turbopack, `cacheComponents: true` — **bắt buộc** bọc `<Suspense>` + gọi `await connection()` từ `"next/server"` cho mọi Server Component đọc DB/`searchParams`/`Date.now()`; **KHÔNG** dùng `export const dynamic = "force-dynamic"`).
- **UI & Ngôn ngữ:** React `19.3.1`, TypeScript `5`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), `lucide-react`, `sonner`, `@base-ui/react`, `class-variance-authority`, `zod` `4.6.7`.
- **CSDL:** MySQL `8.0` (`InnoDB`, `utf8mb4_unicode_ci`) + Prisma ORM `7.10.1` + `@prisma/adapter-mariadb` + `mariadb` (khởi tạo qua `new PrismaMariaDb(process.env.DATABASE_URL)` trong `src/lib/prisma.ts`, output client vào `src/generated/prisma`).
- **Bảo mật:** `bcryptjs`, `jsonwebtoken` (JWT trong Cookie `HttpOnly`, `SameSite=Lax`, **tự dò giao thức HTTPS** từ `x-forwarded-proto`/`request.url` thay vì cứng `NODE_ENV === "production"` để localhost vẫn giữ cookie đăng nhập!), `@upstash/ratelimit` (có fallback in-memory).
- **Dịch vụ TMĐT & BI:**
  - `echarts` `6.1.0` — bắt buộc nạp bằng `next/dynamic(..., { ssr: false })`.
  - `leaflet` `1.9.4` + `react-leaflet` `5.0.0` — bắt buộc nạp bằng `next/dynamic(..., { ssr: false })`.
  - `pdf-lib` + `@pdf-lib/fontkit` + `qrcode` + font `public/fonts/Roboto-Regular.ttf` / `Roboto-Bold.ttf` (ký **SHA-256 + HMAC-SHA256** với `DOC_SIGN_SECRET`).
  - `resend` + `@react-email/components` (fallback `MOCKED` ghi vào bảng `email_logs` khi chưa có API key thật).
- **Các gói KHÔNG cài (đã tối ưu xóa ở `AnhDuy`):** `framer-motion`, `shadcn` CLI, `tw-animate-css` (giảm 156 packages thừa / ~55 MB).

### 1.2 Quy chuẩn Giao diện & Màu sắc (Design System)
- **Font chữ toàn hệ thống:** **`Inter`** (`next/font/google`, `subsets: ["latin", "vietnamese"]`, weight `400..800`, `display: "swap"`). Trong `src/app/globals.css`, ánh xạ **cả `--font-sans` lẫn `--font-mono`** sang `var(--font-inter)` kèm `font-variant-numeric: tabular-nums` trên `.font-mono` (tuyệt đối không dùng font monospace kiểu code cho giá tiền/thông số).
- **Bảng màu High-Contrast Tech Light Mode:**
  - Nền trang: `#F8FAFC` | Bề mặt Card/Table: `#FFFFFF` | Viền: `#E2E8F0`
  - Chữ chính: `#0F172A` | Chữ phụ: `#475569`
  - Màu nhấn CTA / Giá / Highlight: **`#E11D48`** (hover `#BE123C`)
  - Tương thích / Hợp lệ: **`#10B981`** | Cảnh báo: **`#F59E0B`**
  - Sticky Glass Header tối: `bg-slate-900/95 backdrop-blur-md text-white`
- **Khung tràn màn hình hợp lý:** Dùng **`mx-auto w-full max-w-[1600px] px-3 sm:px-5 lg:px-6`** cho **TẤT CẢ** các trang & `Navbar` & `Footer` (không dùng `max-w-7xl` vì bị dư 2 biên trên màn Full HD).

### 1.3 Danh sách tài khoản Demo & Khóa dữ liệu cố định
- **3 tài khoản Demo (mật khẩu chung `123456`):**
  - `admin@pcstore.vn` (`ADMIN`) → điều hướng mặc định `/admin/dashboard`
  - `staff@pcstore.vn` (`STAFF`) → điều hướng mặc định `/admin/operations`
  - `customer@pcstore.vn` (`CUSTOMER`) → điều hướng mặc định `/account`
- **3 Campaign slugs:** `back-to-school-gaming-2026`, `rtx-50-series-launch`, `workstation-creator-pro`
- **5 Voucher codes:** `TECHFORGE500`, `BUILDPC5`, `VGA1000K`, `COMEBACK300`, `NEWBIE200`
- **4 Preset Build PC:** `office` (~13tr), `gaming1080` (~22tr), `creator2k` (~40tr), `hiend4k` (~77tr)

---

## 2. Thiết lập môi trường & chạy local (Windows PowerShell 5.1)

> **Lưu ý PowerShell 5.1:** Không dùng `&&` hoặc `||` — dùng `;` kèm `if ($LASTEXITCODE -eq 0) { ... }`. Nếu bị chặn chạy `.ps1`, thay `npm`/`npx` bằng `npm.cmd`/`npx.cmd`.

1. **Cài đặt & tách nhánh riêng từ `main`:**
   ```powershell
   git clone https://github.com/24110180-create/Nhom08_Website-TMDT-Linh-Kien-PC-TechForge.git
   cd Nhom08_Website-TMDT-Linh-Kien-PC-TechForge
   git checkout main; git pull origin main
   git checkout -b feat/sv1-backend   # SV2: feat/sv2-frontend | SV3: feat/sv3-data-bi
   npm.cmd install
   ```
2. **Cấu hình `.env` (TUYỆT ĐỐI không commit `.env`, không ghi đè `.env` của người khác):**
   ```powershell
   Copy-Item .env.example .env
   ```
   ```env
   DATABASE_URL="mysql://root:<mat-khau>@localhost:3306/techforge_pc"
   JWT_SECRET="<chuoi-ngau-nhien-64-ky-tu>"
   DOC_SIGN_SECRET="<chuoi-ngau-nhien-64-ky-tu>"
   VNP_TMN_CODE="DEMO"
   VNP_HASH_SECRET="DEMO_VNPAY_SECRET_2026"
   VNP_URL="https://sandbox.vnpayment.vn/paymentv2/vpcpay.html"
   VNP_RETURN_URL="http://localhost:3000/api/payments/vnpay/return"
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   ```
   *Mẹo:* Nếu mật khẩu MySQL có ký tự `@` (ví dụ `TechForge@2026`) → phải ghi thành **`%40`** (`TechForge%402026`) trong `DATABASE_URL`!
3. **Bật MySQL 8.0 & nạp CSDL:**
   - Kiểm tra dịch vụ `MYSQL80` đang chạy (`net start MYSQL80` nếu đang dừng).
   - Tạo database rỗng tên `techforge_pc` charset `utf8mb4_unicode_ci` trong MySQL Workbench.
   - Chạy lần lượt:
     ```powershell
     npm.cmd run db:generate
     npm.cmd run db:migrate      # hoặc mở prisma/schema_workbench.sql bằng Workbench → ⚡ Execute
     npm.cmd run db:seed
     ```
4. **Chạy web & kiểm tra trên điện thoại cùng Wi-Fi:**
   ```powershell
   npm.cmd run dev              # mở http://localhost:3000
   # Mở trên điện thoại cùng Wi-Fi:
   npm.cmd run dev -- -H 0.0.0.0
   ```
   *(Khai báo IP Wi-Fi thật vào `allowedDevOrigins` trong `next.config.ts`, không dùng IP VirtualBox `192.168.56.1`.)*
5. **Xử lý thư mục cũ từ `main` (khi chuyển đổi sang schema 19 bảng của `AnhDuy`):**
   - Bỏ `database/techforge_pc.sql` (schema 12 bảng cũ) → thay bằng **`prisma/schema_workbench.sql`**.
   - Bỏ các SVG mặc định `public/{file,globe,next,vercel,window}.svg` và khóa `.techforge-dev-rsa.json` (vì đã dùng HMAC-SHA256).

---

## 3. Ma trận phân chia 3 thành viên (Không đè file)

| Vùng mã nguồn | SV1 | SV2 | SV3 |
|---|:---:|:---:|:---:|
| `prisma/schema.prisma`, `prisma/schema_workbench.sql`, `prisma/migrations/`, `prisma7.config.ts` | ✅ Chính | — | — |
| `prisma/seed.ts` | — | — | ✅ Chính |
| `src/proxy.ts`, `src/lib/*`, `public/fonts/*` | ✅ Chính | Dùng | Dùng |
| `src/app/api/{auth,categories,products,build-pc,cart,vouchers,flash-sales,campaigns,orders,payments,documents,tracking,cron,health}/` | ✅ Chính | Gọi API | Gọi API |
| `src/app/api/admin/operations/` & `src/app/api/admin/{users,campaigns,vouchers,flash-sales,audit-logs}/` | ✅ Chính | — | Gọi API |
| `src/app/api/admin/bi/` (7 endpoints) | — | — | ✅ Chính |
| `src/app/{layout.tsx,globals.css,page.tsx,robots.ts,sitemap.ts,login,register,account}` | — | ✅ Chính | — |
| `src/app/(store)/{products,build-pc,cart,checkout,campaign,verify-document,verify-quote}/` | — | ✅ Chính | — |
| `src/components/{layout,home,store,build-pc,checkout,map,account,documents,emails,providers,shared,ui}/` | — | ✅ Chính | — |
| `public/images/` (`products/`, `banners/`, `MANIFEST.json`), `scripts/fetch-real-images.ts` | — | ✅ Chính | Dùng |
| `src/app/admin/{operations,dashboard}/`, `src/components/admin/*` | — | — | ✅ Chính |
| `docs/ARCHITECTURE_STEP1.md`, `docs/TECHNICAL_REPORT_NOTES.md` | Góp ERD | Góp SEO | ✅ Chính |

---

## 4. Hướng dẫn chi tiết SV1 — CSDL, Backend API, Bảo mật & 3 Dịch vụ TMĐT

**Nhánh:** `feat/sv1-backend` (merge đầu tiên — **Đợt 1**).

### Bước 1.1: Thiết kế Schema 17 nhóm / 19 bảng vật lý InnoDB (`prisma/schema.prisma`)
Đầy đủ khóa ngoại `@relation`, chỉ mục `@@index`, tiền tệ `@db.Decimal(15, 2)`, cột JSON `@db.Json` và `@db.Text`:
1. `users` (`User`) — `role` `ENUM('CUSTOMER','STAFF','ADMIN')`, `failed_login_attempts`, `locked_until`
2. `categories` (`Category`) — `code` (`CPU`, `MAINBOARD`, `RAM`, `VGA`, `SSD`, `PSU`, `CASE`, `COOLER`, `MONITOR`, `KEYBOARD`, `MOUSE`), `group_type` (`CORE_PC` / `PERIPHERAL`)
3. `products` (`Product`) — bắt buộc có **`cost_price`** để tính biên lợi nhuận BI, `specs` (`Json`), `rating_avg`, `review_count`
4. `pc_builds` (`PcBuild`) — `share_code` unique, `segment` (`OFFICE`/`GAMING`/`WORKSTATION`), `utm_source`, `utm_campaign`
5. `pc_build_items` (`PcBuildItem`)
6. `carts` (`Cart`, có `abandoned_email_sent_at`) & `cart_items` (`CartItem`) — *nhóm logic 6 (2 bảng vật lý)*
7. `orders` (`Order`) — `status` (`PENDING`, `CONFIRMED`, `SHIPPING`, `COMPLETED`, `CANCELLED`), `lat`, `lng`, `province`, `distance_km`, `utm_source`, `utm_medium`, `utm_campaign`
8. `order_items` (`OrderItem`) — lưu **`cost_price_snapshot`** tại thời điểm đặt
9. `payments` (`Payment`) — `payment_method` (`VNPAY`, `VIETQR`, `INSTALLMENT`, `COD`), `vnp_secure_hash`, `installment_months`, `monthly_payment`, `payment_status` (`PENDING`, `PAID`, `FAILED`)
10. `digital_documents` (`DigitalDocument`) — `doc_type` (`BUILD_QUOTE`, `ORDER_INVOICE`), `payload_json`, `payload_hash` (`VarChar(64)` SHA-256), `digital_signature` (`Text` HMAC-SHA256)
11. `reviews` (`Review`) — khóa theo `order_id` (`COMPLETED`) để xác thực **Verified Purchase**
12. `campaigns` (`Campaign`) — `slug`, `banner_url`, `utm_campaign`, `discount_badge`
13. `vouchers` (`Voucher`) — `discount_type` (`PERCENT`/`FIXED`), `min_order_amount`, `max_discount`, `category_id`, `usage_limit`, `used_count`
14. `flash_sales` (`FlashSale`) & `flash_sale_items` (`FlashSaleItem`) — *nhóm logic 14 (2 bảng vật lý)*
15. `email_logs` (`EmailLog`) — `email_type` (`ORDER_CONFIRM`/`ABANDONED_CART`), `status` (`SENT`/`FAILED`/`MOCKED`)
16. `event_logs` (`EventLog`) — `event_type` (`page_view`, `product_view`, `build_pc_start`, `add_to_cart`, `begin_checkout`, `purchase`), `device_type` (`Desktop`/`Mobile`), `utm_*`, `ip_address`
17. `audit_logs` (`AuditLog`) — `action`, `target_resource`, `ip_address`, `status` (`SUCCESS`/`FAILURE`/`WARNING`), `details`

Xuất kèm **`prisma/schema_workbench.sql`** qua `prisma migrate diff` để Reverse Engineer vẽ EER Diagram trong MySQL Workbench.

**Chuẩn key JSON `products.specs` (bắt buộc đúng chính tả để SV2 & SV3 khớp 100%):**
- `CPU`: `{ socket, cores, boostClock, tdp, ramSupport[] }`
- `MAINBOARD`: `{ socket, chipset, ramType, ramSlots, formFactor, m2Slots }`
- `RAM`: `{ ramType, capacity, sticks, bus, cas }`
- `VGA`: `{ vram, tdp, recommendedPsu, lengthMm }`
- `SSD`: `{ interface, capacity, readSpeed }`
- `PSU`: `{ wattage, efficiency, standard, modular }`
- `CASE`: `{ supportedFormFactors[], style, maxGpuMm }`
- `COOLER`: `{ type, supportedSockets[], tdpRating }`
- `MONITOR`/`KEYBOARD`/`MOUSE`: `{ size, refreshRate, panel, switchType, dpi, connection }`

### Bước 1.2: Auth, Bảo mật & Middleware (`src/lib/*`, `src/proxy.ts`)
- `src/lib/prisma.ts`: singleton `PrismaClient` dùng `PrismaMariaDb`.
- `src/lib/auth.ts`: `hashPassword` / `verifyPassword` (`bcryptjs`), ký/xác thực JWT trong cookie `pc_auth_token` (`HttpOnly`, `SameSite=Lax`). **Quan trọng:** viết helper `shouldUseSecureCookie(request)` kiểm tra `x-forwarded-proto` / `request.url` bắt đầu bằng `https:` (không gán cứng `secure: process.env.NODE_ENV === "production"` để chạy `next start` ở `http://localhost:3000` không mất cookie).
- `src/lib/audit.ts` & `src/lib/rate-limit.ts`: ghi `audit_logs` mọi thao tác nhạy cảm (login fail, khóa TK sau ≥ 5 lần sai, đổi role, sửa giá/kho, duyệt đơn, sai chữ ký VNPay, nghi vấn click ảo `>20 page_view/phút`).
- `src/proxy.ts`: bảo vệ route `/account`, `/admin/operations`, `/admin/dashboard` và các API nội bộ (`401`/`403`).

### Bước 1.3: Thuật toán Build PC 4 quy tắc & 4 Preset (`src/lib/compatibility.ts`, `src/lib/presets.ts`)
Kiểm tra thời gian thực cho **8 linh kiện cốt lõi** (3 món ngoại vi chỉ cộng tiền, không check tương thích):
1. `CPU.specs.socket === MAINBOARD.specs.socket`
2. `RAM.specs.ramType === MAINBOARD.specs.ramType` và `RAM.specs.sticks * qty <= MAINBOARD.specs.ramSlots`
3. `CASE.specs.supportedFormFactors.includes(MAINBOARD.specs.formFactor)`
4. `requiredWattage = (CPU.tdp + VGA.tdp + 100) * 1.25` đối chiếu `PSU.specs.wattage` (trả về % tải để UI tô màu Xanh `<70%`, Vàng `70–90%`, Đỏ `>90%`).
- 4 Preset: `office` (~13tr), `gaming1080` (~22tr), `creator2k` (~40tr), `hiend4k` (~77tr) — **mọi preset đều phải vượt 4 luật 100%**.

### Bước 1.4: 3 Dịch vụ TMĐT & API lõi
- **VNPay Sandbox (`src/lib/vnpay.ts`):** ký `HMAC-SHA512` tạo URL (`/api/payments/vnpay/create`), kiểm tra chữ ký nghiêm ngặt tại `/return` & `/ipn` (trả `RspCode=97` và ghi `audit_logs` `FAILURE` nếu sai chữ ký), hỗ trợ Simulator nội bộ khi demo.
- **VietQR động:** `/api/payments/vietqr/confirm`.
- **Trả góp mô phỏng:** lưu `installment_months` (`3`/`6`/`9`/`12`) và `monthly_payment` trong `payments`.
- **PDF + QR + Chữ ký số (`src/lib/signature.ts`, `src/lib/pdf-document.ts`):**
  - `canonicalizeJson` sắp xếp key đệ quy → `payload_hash = SHA-256` → `digital_signature = HMAC-SHA256(payload_hash, DOC_SIGN_SECRET)` → so sánh bằng `crypto.timingSafeEqual`.
  - Nhúng font `public/fonts/Roboto-Regular.ttf` / `Roboto-Bold.ttf` qua `@pdf-lib/fontkit` để xuất tiếng Việt có dấu không lỗi ô vuông; chèn mã QR trỏ tới `/verify-document?code=<doc_code>`.
- **Email (`src/lib/email.ts` + `/api/cron/abandoned-cart`):** gửi email xác nhận đơn hàng & quét giỏ hàng bỏ quên > 15–30 phút kèm mã `COMEBACK300` (nếu thiếu SMTP/Resend key → ghi `status='MOCKED'` vào `email_logs`).
- **Transaction an toàn:** trong `POST /api/orders`, dùng `prisma.$transaction()` để trừ kho, cộng `used_count` voucher, tính `distance_km` (Haversine từ kho TP.HCM) & `shipping_fee`, tạo `Order` + `OrderItem` (`cost_price_snapshot`) + `Payment`.
- **Phân quyền Staff nghiêm ngặt:** trong `/api/admin/operations/products`, **ẩn/loại bỏ trường `costPrice`** khi người gọi là `STAFF` (chỉ trả cho `ADMIN`).

---

## 5. Hướng dẫn chi tiết SV2 — UI/UX, Ảnh 75/75, Build PC, Checkout, Auth Glassmorphism, Marketing & SEO

**Nhánh:** `feat/sv2-frontend` (pull `main` sau khi SV1 merge Đợt 1).

### Bước 2.1: Font `Inter`, `globals.css` & Bố cục tràn màn hình `max-w-[1600px]`
- **`src/app/layout.tsx`:** nạp duy nhất font **`Inter`** (`latin`, `vietnamese`, weight `400..800`, `display: "swap"`), bọc `<TrackingProvider />` và `<Navbar />` trong `<Suspense>`, kèm `<Toaster richColors position="top-right" />`.
- **`src/app/globals.css`:** đặt `--font-sans` và `--font-mono` cùng về `var(--font-inter)` + `.font-mono { font-variant-numeric: tabular-nums; }` + `@keyframes flyoutIn` (`140ms`) cho tab mega-menu xổ ngang.
- **Tất cả 12 layout wrapper** (`Navbar`, `Footer`, `/`, `/products`, `/products/[slug]`, `/build-pc`, `/cart`, `/checkout`, `/campaign/[slug]`, `/account`, `/admin/dashboard`, `/admin/operations`) dùng **`mx-auto w-full max-w-[1600px] px-3 sm:px-5 lg:px-6`**.

### Bước 2.2: Bộ ảnh thật **75/75 sản phẩm riêng biệt + 6 banner tối ưu nhẹ**
- Tuyệt đối **không dùng hotlink ngoài**, **không lặp lại 1 ảnh cho 2 sản phẩm** (đặc biệt trong cùng hàng danh mục).
- Viết `scripts/fetch-real-images.ts` tải ảnh thật chất lượng cao vào `public/images/products/` (75 file đúng hãng/dòng: `Intel i7-13700K`, `i9-14900KF`, `Kingston NV2`, `Samsung 980/990 PRO`, `WD SN850X`, `RTX 5060 Ti`, `RTX 5070 Ti`, `RX 7900 XT`, `Logitech G502`, `Razer DeathAdder`...) + **6 banner** vào `public/images/banners/`:
  - `banner-hero.jpg` (~100 KB, 16:9 `1344×756`): **Full bộ PC** (thùng case kính RGB + màn hình + bàn phím cơ + chuột không dây, mảng trái tối mịn cho tiêu đề).
  - `banner-build-pc.jpg`: dàn PC showcase khung mở RGB đỏ.
  - `banner-flash-sale.jpg`: gian hàng gaming / PC tản nước RGB.
  - `banner-campaign-gaming.jpg` (~70 KB): giải đấu Esports.
  - `login-glass-bg.jpg` (~153 KB): bàn phím cơ LED xanh nền gỗ tối.
  - `register-glass-bg.jpg` (~313 KB): nội thất dàn PC RGB custom.
- **Nén toàn bộ ảnh > 300 KB** (sản phẩm max `960px`, banner max `1440px`, JPEG quality `82%`) → giữ `public/` gọn **~13.4 MB** mà vẫn sắc nét.
- Sinh `public/images/MANIFEST.json` xác nhận **75/75 unique MD5 (`0` duplicate)** + tạo `<ProductImage />` dùng chung (`onError` fallback theo danh mục, `loading="lazy"`, `alt` chuẩn SEO).

### Bước 2.3: Header, Mobile Drawer & Trang chủ (`Navbar`, `HeroCategoryMenu`, `CategoryProductRow`)
- **`Navbar` (`src/components/layout/navbar.tsx`):**
  - Sticky Glass Header tối (`h-16`), Mega Menu desktop, Smart Search gợi ý sản phẩm tức thì.
  - **Lỗi bắt buộc tránh trên Mobile:** đặt Slide-over Mobile Drawer **BÊN NGOÀI `<header className="backdrop-blur-md">`** (trong Fragment, `z-[70] h-[100dvh]`) để không bị CSS containing-block làm kẹt menu không bấm được trên điện thoại; khóa cuộn nền khi mở; thêm dải danh mục trượt ngang ngay dưới header mobile.
- **Trang chủ (`src/app/page.tsx`) + `HeroCategoryMenu` (`src/components/home/hero-category-menu.tsx`):**
  - Khóa cứng chiều cao desktop Hero Bento Grid **`lg:h-[476px] xl:h-[488px]`**, `min-h-0` và **`absolute inset-0 h-full w-full object-cover`** cho cả 3 ảnh banner (tuyệt đối không để ảnh gốc đẩy vỡ chiều cao!).
  - **Sidebar trái tối giản kiểu Hoàng Hà PC / HACOM:** nền trắng phẳng `#FFFFFF`, icon nét mảnh đơn sắc, tên 1 dòng, mũi tên `>` mờ (không làm icon cầu vồng hay hộp đen nặng). Khi rê chuột → dòng đổi **`bg-[#E11D48] text-white`**, đồng thời **nháy ra Mega-Flyout full chiều cao bên phải** gồm 4 cột lọc nhanh (dẫn `/products?...`), cột hãng, và **4 sản phẩm nổi bật tải thật từ `/api/products?category=CODE&limit=4`** (cache theo danh mục). Thêm 2 dòng gọn cuối sidebar: `Xây dựng Cấu hình PC` (có flyout 4 preset) & `Xác thực Báo giá PDF`.
  - **Flash Sale Countdown** (`flash-sale-section.tsx`) + thanh tiến trình `sold_count / stock_limit`.
  - **11 hàng trượt ngang (`category-product-row.tsx`)** hiển thị **trọn bộ 75 sản phẩm** (không ẩn sản phẩm), lọc hãng ngay trên hàng, nút `<`/`>` desktop + swipe `snap-x` mobile + `scroll-mt-24` + `2xl:w-[15.9%]` (6 thẻ/hàng trên màn rộng).
- **Thẻ sản phẩm (`product-card.tsx`):** kiểu GearVN — nhãn `Giảm XX%` hồng nhạt `bg-rose-50/95 text-[#E11D48]`, tên `font-semibold`, hộp thông số nền `#F1F5F9` chữ thường, giá gốc gạch ngang + `-XX%`, giá bán đỏ `tabular-nums`, và cụm **`ProductCardActions`** gồm nút **`Mua ngay`** (thêm & nhảy thẳng `/checkout`), nút `+` giỏ hàng và nút Build PC.

### Bước 2.4: Danh mục, Chi tiết SP, Build PC Studio, Checkout & Account
- **`/products` (`products-catalog.tsx`):** bộ lọc đa tiêu chí theo `brand`, `socket`, `ramType`, `capacity`, `wattage`, `formFactor`, `minPrice`/`maxPrice`, `inStock`, `sort`.
- **`/products/[slug]`:** nút **`MUA NGAY`** lớn kiểu GearVN (`buy-now-button.tsx`), Verified Purchase Review (chỉ cho `Customer` có đơn `COMPLETED`), **3 loại JSON-LD Schema Markup** (`Product`, `AggregateRating/Review`, `BreadcrumbList`), `generateMetadata` + Open Graph.
- **`/build-pc` & `/build-pc/[shareCode]`:** bảng PCPartPicker 8 món lõi + 3 ngoại vi, thanh đo công suất PSU đa màu, 4 nút **1-Click Preset Builds**, Slide-over Drawer tự gắn nhãn **"Tương thích"** và đẩy lên đầu, lưu nháp `localStorage`, nút tạo link chia sẻ, xuất PDF ký số QR, thêm trọn bộ vào giỏ hàng.
- **`/verify-document`** (và alias `/verify-quote`): nhập `doc_code` hoặc quét QR báo xanh Hợp lệ / đỏ Cảnh báo giả mạo.
- **`/cart` & `/checkout`:** kèm **`CheckoutStepper`** 3 bước; Checkout tích hợp **Leaflet + OSM (`ShippingMap`, `ssr: false`)** ghim vị trí & tính phí ship theo km, chọn **VNPay Sandbox (+ Simulator)** / **VietQR động** / **Trả góp 3–12 tháng** / **COD**, áp mã Voucher.
- **`/account`:** 4 tab (*Hồ sơ*, *Đơn hàng của tôi* kèm tải Hóa đơn PDF & nút Đánh giá, *Cấu hình PC đã lưu*, *Kho Voucher*).
- **`/campaign/[slug]`:** Landing Page chiến dịch UTM + `TrackingProvider` tự lưu `utm_*` vào cookie & bắn `POST /api/tracking/event` thật (`page_view`, `product_view`, `build_pc_start`, `add_to_cart`, `begin_checkout`, `purchase`).
- **Technical SEO:** `src/app/robots.ts`, `src/app/sitemap.ts` động theo slug sản phẩm & chiến dịch.

### Bước 2.5: Trang `/login` & `/register` phong cách Glassmorphism
- Ảnh nền full màn hình qua `next/image` (`fill priority sizes="100vw"`): `login-glass-bg.jpg` và `register-glass-bg.jpg` (`blur-[2px]`), phủ gradient xanh băng–đỏ rose dịu mắt.
- Thẻ kính mờ chính giữa: `rounded-[30px] border border-white/30 bg-white/[0.13] backdrop-blur-2xl shadow-[0_28px_90px_-14px_rgba(15,23,42,0.72)]` + tia phản quang cạnh trên.
- Icon `Cpu` kính mờ, ô input trong suốt kèm **nút mắt ẩn/hiện mật khẩu**, checkbox `Ghi nhớ đăng nhập`, nút chính **viên thuốc trắng đặc** có mũi tên `→`.
- **3 nút đăng nhập Demo dạng kính mờ** (`Admin`, `Staff`, `Customer` — mật khẩu `123456`) ở `/login`, nút nổi `← Về trang chủ` góc trên trái.

---

## 6. Hướng dẫn chi tiết SV3 — Seed Data, Staff Ops, Admin BI Dashboard & Tài liệu Báo cáo

**Nhánh:** `feat/sv3-data-bi` (pull `main` sau khi SV1 & SV2 merge — **Đợt 3**).

### Bước 6.1: `prisma/seed.ts` Idempotent
Chạy lặp lại không nhân đôi dữ liệu (kiểm tra `existingOrdersCount >= 300`):
- **15 users** (`admin@pcstore.vn`, `staff@pcstore.vn`, `customer@pcstore.vn`, 12 khách mẫu — có 1 tài khoản bị khóa `failed_login_attempts >= 5`).
- **11 categories**, **75 products** (`cost_price` = 75%–88% giá bán, **75/75 `imageUrl` riêng biệt khớp `MANIFEST.json`**).
- **24 pc_builds** (189 items), **380 orders** trải đều ~5.5 tháng (`165` ngày) qua các nguồn UTM (`facebook`, `tiktok`, `youtube`, `google`, `direct`) và 12 tỉnh/thành Việt Nam có `lat`/`lng` thật (TP.HCM, Hà Nội, Đà Nẵng, Bình Dương, Đồng Nai, Cần Thơ, Hải Phòng, Khánh Hòa, Nghệ An, Huế, Bắc Ninh, Vũng Tàu).
- **2,129 order_items** (có `cost_price_snapshot`), **380 payments**, **20 digital_documents**, **130 reviews** (từ đơn `COMPLETED`), **3 campaigns**, **5 vouchers**, **1 flash_sale** (8 items), **22 email_logs**, **1,883 event_logs** đủ các bước phễu, **25 audit_logs** (chèn mẫu lỗi chữ ký VNPay, đơn hủy liên tiếp & nghi vấn click ảo `>20 page_view/phút`).
- **Giỏ hàng bỏ quên mẫu** cho `customer@pcstore.vn` (2 SP, `updated_at` lùi 2 giờ) để bấm demo **Chạy quét Abandoned Cart ngay**.

### Bước 6.2: 7 API BI (`/api/admin/bi/*` — chỉ `ADMIN`, chặn `STAFF`/`CUSTOMER` `403`)
1. `overview`: 4 KPI (Doanh thu, Biên lợi nhuận ròng, Tỷ lệ chuyển đổi Build PC→Đơn, Cảnh báo an toàn).
2. `network`: gom cặp `product_id` xuất hiện cùng `order_id`/`pc_build_id` → Top 20 `nodes` & `links` (Sankey/Network).
3. `profit`: `(unit_price - cost_price_snapshot) * quantity` & tỷ suất `%` theo 11 danh mục.
4. `funnel`: `page_view → build_pc_start → add_to_cart → begin_checkout → purchase` phân rã theo UTM.
5. `timeseries-geo`: chuỗi thời gian doanh thu/đơn + gom nhóm tỉnh/tọa độ.
6. `security`: lỗi thanh toán/chữ ký VNPay, TK đăng nhập sai ≥ 5 lần, đơn hủy bất thường, IP `>20 page_view/phút`.
7. `data-summary`: đếm số dòng cả **19 bảng**, khoảng ngày dữ liệu, % phân bố danh mục/trạng thái/UTM.

### Bước 6.3: Giao diện Staff (`/admin/operations`) & Admin BI (`/admin/dashboard`)
- **`operations-console.tsx` (`STAFF` & `ADMIN`):** bảng Data Table tồn kho thấp, duyệt trạng thái đơn hàng, thêm/sửa linh kiện kèm form thông số tương thích chuẩn hóa, tra cứu mã chứng từ PDF. **Ẩn hoàn toàn** menu BI/Lợi nhuận/User và **không hiển thị `costPrice`** với `STAFF`.
- **`bi-dashboard-client.tsx` (`ADMIN` only):**
  - Global Filter Bar cố định (Thời gian, Danh mục, Kênh UTM) + Cross-filtering / Drill-down.
  - 4 tầng KPI & **5 biểu đồ Apache ECharts** (`echarts-box.tsx`, `next/dynamic(..., { ssr: false })`).
  - **Bản đồ Việt Nam phân bố đơn hàng** (`vietnam-geo-map.tsx` — Leaflet, `ssr: false`).
  - Các tab: *Tổng quan BI*, *Giám sát An toàn & Audit Logs*, *Quản lý User/Role*, *Marketing (UTM Link Builder dùng đúng slug `back-to-school-gaming-2026` / `rtx-50-series-launch` / `workstation-creator-pro`, Voucher, Flash Sale, nút **Chạy quét Abandoned Cart ngay**)*, và *Data Summary (19 bảng)*.

### Bước 6.4: Tài liệu Báo cáo & Kịch bản Demo
- **`docs/ARCHITECTURE_STEP1.md`:** ERD 17 nhóm / 19 bảng + Ma trận RBAC 3 Role & Anonymous.
- **`docs/TECHNICAL_REPORT_NOTES.md`:** Bảng chuỗi giá trị B2C, 3 sơ đồ Mermaid (ERD, Flowchart Build PC 4 luật, Sequence Diagram VNPay/PDF ký số), Kịch bản Demo đầu–cuối từ link UTM → Build PC → Checkout → BI Dashboard nhảy số trực tiếp.
- **Điều phối Báo cáo cuối kỳ (≥ 40 trang IEEE):** SV1 viết chương CSDL/Kiến trúc/Thanh toán/Bảo mật; SV2 viết chương UI/UX/Build PC/SEO/Marketing; SV3 viết chương Dữ liệu/BI Dashboard/Đánh giá/Kết luận + quay Video demo HD dự phòng.

---

## 7. Danh sách đầy đủ 56 Routes / API Endpoints cần đạt

- **Trang người dùng (12):** `/`, `/products`, `/products/[slug]`, `/build-pc`, `/build-pc/[shareCode]`, `/campaign/[slug]`, `/cart`, `/checkout`, `/account`, `/login`, `/register`, `/verify-document` (+ alias `/verify-quote`).
- **Trang quản trị (2):** `/admin/operations`, `/admin/dashboard`.
- **SEO & System (3):** `/robots.txt`, `/sitemap.xml`, `/api/health`.
- **Auth (4):** `/api/auth/{login,logout,register,me}`.
- **Catalog & Build PC (7):** `/api/categories`, `/api/products`, `/api/products/[slug]`, `/api/products/[slug]/reviews`, `/api/build-pc`, `/api/build-pc/presets`, `/api/build-pc/share/[code]`.
- **Store, Orders & Marketing (7):** `/api/cart`, `/api/vouchers/validate`, `/api/flash-sales/active`, `/api/campaigns/[slug]`, `/api/orders`, `/api/orders/[id]`, `/api/cron/abandoned-cart`.
- **Payments, Docs & Tracking (7):** `/api/payments/vnpay/{create,return,ipn}`, `/api/payments/vietqr/confirm`, `/api/documents/{generate,verify}`, `/api/tracking/event`.
- **Admin Ops & Management (7):** `/api/admin/operations/{products,orders,inventory}`, `/api/admin/{users,campaigns,vouchers,flash-sales,audit-logs}`. *(Tổng 8 endpoint tính riêng từng route = **56 route build** trong `next build`.)*
- **Admin BI (7):** `/api/admin/bi/{overview,network,profit,funnel,timeseries-geo,security,data-summary}`.

---

## 8. Quy trình Git, Commit tiếng Việt & Ghép code 3 đợt về `main`

1. **Quy ước Commit tiếng Việt rõ ràng** theo từng bước (không dồn 1 commit khổng lồ):
   - `feat(db): khởi tạo schema 19 bảng InnoDB và file schema_workbench.sql`
   - `feat(auth): cài đặt JWT HttpOnly, RBAC proxy và chống brute-force`
   - `feat(assets): tải và nén 75 ảnh linh kiện riêng biệt không trùng lặp`
   - `feat(ui): dựng trang chủ tràn màn hình, mega-flyout và 11 hàng sản phẩm`
   - `feat(auth-ui): thiết kế trang đăng nhập/đăng ký Glassmorphism`
   - `feat(bi): hoàn thiện 7 API BI và dashboard ECharts + Leaflet geo-map`
2. **Thứ tự ghép PR về `main`:**
   - **Đợt 1:** `main ← feat/sv1-backend`
   - **Đợt 2:** SV2 chạy `git fetch origin; git rebase origin/main` → xử lý xung đột (nếu có) → `main ← feat/sv2-frontend`
   - **Đợt 3:** SV3 chạy `git fetch origin; git rebase origin/main` → chạy `db:seed` kiểm tra 19 bảng → `main ← feat/sv3-data-bi`
3. **Bộ lệnh bắt buộc pass trước khi Merge PR:**
   ```powershell
   npm.cmd run typecheck; if ($LASTEXITCODE -eq 0) { npm.cmd run lint }; if ($LASTEXITCODE -eq 0) { npm.cmd run build }
   ```

---

## 9. Checklist Nghiệm thu 100% Khớp `AnhDuy`

- [ ] `prisma/schema.prisma` đủ **19 bảng InnoDB**, `Reverse Engineer` trên MySQL Workbench lên sơ đồ EER đẹp.
- [ ] `prisma/seed.ts` chạy 2 lần liên tiếp không nhân đôi đơn hàng (idempotent), đủ **75 SP / 380 đơn / 1,883 event_logs / 25 audit_logs**.
- [ ] **75/75 ảnh sản phẩm riêng biệt** (0 trùng MD5 trong `public/images/MANIFEST.json`), `banner-hero.jpg` full bộ PC (~100 KB), `public/` < 15 MB.
- [ ] Font **`Inter`** đồng nhất toàn web (không còn chữ monospace thô trên giá tiền/thông số), khung **`max-w-[1600px]`**.
- [ ] Sidebar trắng tối giản kiểu HACOM rê chuột **nháy ra Mega-Flyout**, Hero khóa cao **`lg:h-[476px] xl:h-[488px]`** không tràn xuống dưới.
- [ ] Đủ **11 hàng trượt ngang** hiển thị trọn 75 SP kèm nút **`Mua ngay`** nhảy thẳng `/checkout`; Mobile Drawer bấm mở mượt trên điện thoại.
- [ ] `/login` & `/register` **Glassmorphism** nền PC Gaming/bàn phím cơ RGB, giữ đủ 3 nút Demo (`admin@pcstore.vn`, `staff@pcstore.vn`, `customer@pcstore.vn` / `123456`).
- [ ] Build PC kiểm tra đủ 4 luật + 4 preset + xuất PDF tiếng Việt có QR & xác thực `/verify-document` bắt được dữ liệu giả mạo.
- [ ] Checkout có bản đồ Leaflet tính phí ship km + VNPay Simulator (bắt sai chữ ký `RspCode=97`) + VietQR + Trả góp 3/6/9/12 tháng.
- [ ] RBAC chuẩn: `CUSTOMER` → `403` Ops/BI; `STAFF` → `200` Ops (ẩn `costPrice`) / `403` BI; `ADMIN` → `200` cả 7 API BI.
- [ ] `npm.cmd run typecheck`, `npm.cmd run lint` (**0 lỗi, 0 cảnh báo**), `npm.cmd run build` (**56/56 route**) đều pass sạch.
