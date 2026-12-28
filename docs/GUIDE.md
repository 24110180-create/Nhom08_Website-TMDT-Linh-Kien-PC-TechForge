# Hướng Dẫn Chi Tiết Thực Hiện Đồ Án — Nhóm 08 (TechForge PC)

> **Môn học:** Thương mại Điện tử (`ECOM430984`)  
> **Đề tài số 3 (A-3):** *Website TMĐT Linh kiện PC & Thiết bị Công nghệ tích hợp công cụ Build PC tự động*  
> **Nhánh khung chuẩn:** `main` (mỗi thành viên tách nhánh riêng từ `main` để phát triển và ghép lại).

---

## 1. Mô Tả Chung & Hướng Đi Của Dự Án

### 1.1. Mô hình TMĐT & Bài toán nghiệp vụ
- **Mô hình:** **B2C Smart Retail** (bán lẻ trực tuyến chuyên doanh 8 nhóm linh kiện PC: `CPU`, `MAINBOARD`, `RAM`, `VGA`, `SSD`, `PSU`, `CASE`, `COOLER`) kết hợp dịch vụ lắp ráp cấu hình thông minh, báo giá điện tử ký số và phân tích dữ liệu kinh doanh.
- **Đối tượng người dùng:**
  - **`CUSTOMER`:** Duyệt/lọc linh kiện, dùng Build PC Studio & AI Advisor, lưu/chia sẻ link cấu hình, xuất báo giá PDF có mã QR xác thực, đặt hàng (VNPay / COD / Trả góp + bản đồ giao hàng) và theo dõi đơn cá nhân (`/orders`).
  - **`STAFF`:** Quản lý sản phẩm, giá vốn/giá bán, tồn kho (`/admin/products`) và xử lý trạng thái đơn hàng (`/admin/orders`).
  - **`ADMIN`:** Toàn quyền hệ thống + truy cập **BI Command Center (`/admin/dashboard`)** phân tích doanh thu, lợi nhuận, phễu chuyển đổi và giám sát an toàn hệ thống (`SecurityLog`).

### 1.2. Chuỗi giá trị & Luồng chạy đầu–cuối (End-to-End Flow)
```text
[1. Thu hút Traffic]        SEO kỹ thuật + Schema JSON-LD + Link chia sẻ cấu hình (?utm_source=user_share)
         │
         ▼
[2. Tư vấn & Build PC]      Xem SP (/products/[slug]) -> Build PC Studio (/build-pc) kiểm tra tương thích + AI Advisor
         │                  -> Xuất PDF ký số RSA/SHA-256 + mã QR tra cứu (/verify-quote)
         ▼
[3. Chuyển đổi & Khuyến mãi] Giỏ hàng (/cart) + Voucher/Email Remarketing theo phân khúc (GAMING/WORKSTATION/OFFICE)
         │
         ▼
[4. Thanh toán & Giao nhận] Checkout (/checkout): Bản đồ Leaflet/OSM tính phí ship + Trả góp 3-12 tháng + VNPay Sandbox
         │                  -> Gửi Email xác nhận & khách theo dõi đơn tại /orders
         ▼
[5. Phân tích & Bảo mật]    Admin BI Dashboard (/admin/dashboard): 5 biểu đồ ECharts tương tác + Giám sát SecurityLog
```

### 1.3. Chiến lược nhánh Git & Giao diện chuẩn trên `main`
- **`main`:** Khung xương chuẩn (CSDL MySQL 8.0, 12 bảng Prisma, hợp đồng API/Tracking, tài nguyên font/ảnh và đầy đủ các trang khung chờ theo phong cách sáng **Light Precision Tech Lab — Apple/Linear**). **Không code trực tiếp lên `main`.**
- **`feat/sv1-...`, `feat/sv2-...`, `feat/sv3-...`:** Nhánh riêng của từng thành viên tách ra từ `main`.
- **`develop`:** Nhánh tham khảo giao diện tối cũ; nhóm tự triển khai phần việc của mình trên nhánh tách từ `main` để nắm vững toàn bộ mã nguồn khi bảo vệ.

### 1.4. Quy chuẩn Thiết kế & Kỹ thuật chung (Next.js 16)
- **Hệ màu & UI/UX thống nhất (`src/app/globals.css`):** Nền Porcelain `#F6F7FB` (`.bg-tech-ambient`), bề mặt thẻ trắng `#FFFFFF`, khay phụ `#F8FAFC`/`#EEF1F7`, chữ chính `#0F172A`, màu nhấn chính **Electric Cobalt `#2563EB`** và điểm nhấn phụ **Cam Đồng `#EA580C`**. Dùng font `Plus Jakarta Sans` + `Geist Mono` + class `.tabular-nums` cho mọi con số/giá tiền.
- **Tối ưu ảnh (`next/image`):** Luôn dùng `<Image />` của `next/image` (không dùng thẻ `<img>` thô để tránh lỗi/cảnh báo `eslint` khi ghép code).
- **Quy tắc Next.js 16 (`cacheComponents: true`):** Bất kỳ Client Component nào sử dụng `usePathname()` hoặc `useSearchParams()` (như `Navbar`, `AdminSidebar`, trang `/products`, `/verify-quote`) đều **phải bọc trong `<Suspense>`** để `npm.cmd run build` prerender không bị lỗi.

---

## 2. Hướng Dẫn Cài Đặt & Chạy Dự Án (Local)

### 2.1. Yêu cầu môi trường trên máy từng thành viên
- **Node.js** (v20+ khuyến nghị) & **npm**
- **MySQL Server 8.0** (service `MYSQL80`) + **MySQL Workbench**
- **Git** & Trình duyệt Chrome (để kiểm tra UI và chấm điểm **Google Lighthouse**)

### 2.2. Các bước cài đặt từ nhánh `main`

#### Bước 1: Tải mã nguồn & tách nhánh làm việc riêng cho từng SV
Mỗi thành viên clone repo về máy, đứng ở nhánh `main` mới nhất rồi chạy **đúng 1 dòng tách nhánh** theo vai trò của mình (tuyệt đối không code trực tiếp trên `main` hay `develop`):

```powershell
git clone https://github.com/24110180-create/Nhom08_Website-TMDT-Linh-Kien-PC-TechForge.git
cd Nhom08_Website-TMDT-Linh-Kien-PC-TechForge
git checkout main
git pull origin main

# Chọn ĐÚNG 1 lệnh theo vai trò của bạn:
git checkout -b feat/sv1-backend              # Dành cho SV1 (Backend, Services & Security)
git checkout -b feat/sv2-frontend-marketing   # Dành cho SV2 (Frontend & Digital Marketing)
git checkout -b feat/sv3-data-dashboard       # Dành cho SV3 (Data Seed & Interactive Dashboard)
```

Sau khi tạo nhánh xong, đẩy nhánh trống lên GitHub để lưu mốc làm việc và kiểm tra chắc chắn bạn đang đứng đúng nhánh (`git branch`):
```powershell
git push -u origin HEAD
```
*(Khi làm việc hàng ngày, bạn chỉ `git add .`, `git commit -m "..."` rồi `git push` lên đúng nhánh `feat/sv*` của mình; không push thẳng lên `main`.)*

#### Bước 2: Cài đặt thư viện
```powershell
npm.cmd install
```
> **Lưu ý PowerShell trên Windows:** Nếu gặp lỗi `npm.ps1 cannot be loaded because running scripts is disabled`, hãy dùng `npm.cmd` / `npx.cmd`, hoặc mở PowerShell chạy 1 lần lệnh: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` (bấm `Y`).

#### Bước 3: Cấu hình biến môi trường (`.env`)
```powershell
Copy-Item .env.example .env
```
Mở file `.env` và cập nhật `DATABASE_URL` đúng với tài khoản MySQL của bạn:
```env
DATABASE_URL="mysql://root:MAT_KHAU_MYSQL@localhost:3306/techforge_pc"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
JWT_SECRET="thay-bang-chuoi-bi-mat-dai-64-ky-tu"
```
> **Mẹo:** Nếu mật khẩu MySQL có ký tự đặc biệt như `@`, phải mã hóa thành `%40` trong `DATABASE_URL` (VD: `TechForge@2026` → `TechForge%402026`). Các key như `GEMINI_API_KEY`, `VNPAY_TMN_CODE`, `RESEND_API_KEY`, `UPSTASH_REDIS_*` để trống vẫn chạy được ở chế độ Demo/Fallback khi dev.

#### Bước 4: Bật MySQL 8.0 & Tạo Database bằng MySQL Workbench
1. Đảm bảo service **`MYSQL80`** đang chạy (nếu chưa, mở PowerShell quyền **Administrator** chạy `net start MYSQL80`, hoặc bật trong `services.msc`).
2. Mở **MySQL Workbench** → kết nối tới `127.0.0.1:3306` (`user: root`).
3. Bấm **`File` → `Open SQL Script...`** (`Ctrl + Shift + O`) → chọn **`database/schema.sql`** → bấm biểu tượng **tia sét đầu tiên ⚡** để tạo database `techforge_pc`, 12 bảng và 4 SQL Views (`v_products`, `v_orders`, `v_category_revenue`, `v_funnel_summary`). *(Lưu ý: chỉ chạy `database/schema.sql` trên `main` để tạo khung CSDL sạch cho nhóm tự code/seed; không chạy nhầm `database/techforge_pc.sql` trừ khi chỉ muốn test dữ liệu có sẵn).*
4. Quay lại terminal chạy lệnh sinh Prisma Client:
   ```powershell
   npm.cmd run db:generate
   ```

#### Bước 5: Chạy server phát triển & kiểm tra kết nối
```powershell
npm.cmd run dev
```
- Mở **`http://localhost:3000`**: thấy giao diện sáng Light Tech Lab và thanh trạng thái báo xanh **`MySQL 8.0 đã sẵn sàng`** (`GET /api/health`) là môi trường đã hoàn chỉnh.
- Mỗi khi kéo (`git pull`) thay đổi mới từ `main` hoặc chạy xong `next build`, nhớ bấm `Ctrl + C` tắt server cũ rồi chạy lại `npm.cmd run dev` (và `Ctrl + Shift + R` trên trình duyệt) để không dính cache cũ.
- Khi cần kiểm tra nhanh dữ liệu trong Workbench, mở tab `database/workbench_queries.sql`, đặt con trỏ vào từng câu `SELECT` và bấm **⚡I** (`Ctrl + Enter`).

---

## 3. Bảng Phân Công & Hướng Dẫn Chi Tiết Từng Thành Viên

| Vai trò | Nhiệm vụ chính (theo khung đề tài) | Phần phụ trách cụ thể cần hoàn thiện từ khung `main` | File / Thư mục liên quan trên `main` |
| :---: | :--- | :--- | :--- |
| **SV1**<br>*(Backend, Services & Security)* | • Thiết kế CSDL<br>• API hệ thống<br>• Cổng thanh toán & dịch vụ TMĐT (QR, bản đồ, chữ ký số)<br>• Bảo mật & phân quyền | • Vận hành CSDL MySQL 8.0 (12 bảng) & kết nối Prisma; trả JSON chuẩn qua `api-response.ts`<br>• API lõi: đăng ký/đăng nhập (`auth`), tìm kiếm & lọc SP (`products`), đặt hàng (`orders`), lưu/tải Build PC (`build-pc`), thuật toán tương thích (`CPU–Mainboard–RAM–PSU`) & gợi ý cấu hình (`ai-advisor`)<br>• Dịch vụ TMĐT: **VNPay Sandbox** (HMAC-SHA512) + API **trả góp**, **xuất báo giá PDF ký số RSA + mã QR** + xác thực `/api/build-pc/quotation/verify`, **bản đồ Leaflet/OSM** tính khoảng cách & phí ship, gửi email (`email`)<br>• Bảo mật: mã hóa `bcryptjs`, JWT `HttpOnly`, phân quyền RBAC (`CUSTOMER`/`STAFF`/`ADMIN`), Rate Limiting, chống SQLi/XSS/CSRF & ghi `SecurityLog` | • `database/schema.sql`, `prisma/schema.prisma`, `prisma7.config.ts`<br>• `src/lib/prisma.ts`, `src/lib/compatibility.ts`, `src/lib/api-response.ts`, `src/lib/contracts.ts`<br>• `src/app/api/auth/`, `products/`, `orders/`, `build-pc/`, `ai-advisor/`, `payment/`, `email/`, `health/`<br>• `public/fonts/` *(font PDF)* |
| **SV2**<br>*(Frontend & Digital Marketing)* | • Giao diện UI/UX<br>• Tối ưu SEO kỹ thuật<br>• Tracking sự kiện & UTM<br>• Công cụ khuyến mãi / Email / Affiliate | • Thay thế các trang khung chờ bằng UI thật (Responsive, giữ hệ màu **Light Precision Tech Lab `#F6F7FB` + `#2563EB`** & `next/image`): Trang chủ, Danh mục & Chi tiết SP, **Build PC Studio**, Cấu hình chia sẻ, Giỏ hàng, Checkout (bản đồ + trả góp + VNPay), Theo dõi đơn hàng (`/orders`), Xác thực báo giá, Đăng nhập/Đăng ký<br>• **Technical & On-page SEO**: Meta Title/Description, Open Graph, `robots.ts`, `sitemap.ts` (bổ sung slug động), **Schema Markup JSON-LD** (`Product`, `AggregateRating`, `BreadcrumbList`) & đo **Google Lighthouse**<br>• **Tracking sự kiện**: ghi nhận `EVENT_NAMES` (`page_view`, `product_view`, `build_pc_start/complete`, `add_to_cart`, `begin_checkout`, `purchase`) + lưu `UTM_SOURCES` xuyên phiên<br>• **Tiếp thị số**: **link chia sẻ cấu hình PC (`User-generated traffic`)** gắn UTM, **banner/voucher Remarketing** theo phân khúc & **Email HTML** chăm sóc khách hàng | • `src/app/page.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts`<br>• `src/app/(store)/products/`, `build-pc/`, `cart/`, `checkout/`, `orders/`, `verify-quote/`<br>• `src/app/login/`, `src/app/register/`<br>• `src/components/store/`, `build-pc/`, `checkout/`, `map/`, `emails/`, `ui/`<br>• `src/app/api/events/` *(phía gửi log)*<br>• `public/images/products/` |
| **SV3**<br>*(Data & Interactive Dashboard)* | • Pipeline tổng hợp dữ liệu (ETL/truy vấn phân tích)<br>• Interactive Analytics Dashboard<br>• Phân tích phễu chuyển đổi<br>• Giám sát an toàn hệ thống | • Tạo dữ liệu mẫu chuẩn mực (`prisma/seed/`): **50–100 sản phẩm** và **200–500 giao dịch** trải dài **3–6 tháng**, kèm `EventLog` & `SecurityLog` (và kiểm tra qua `database/workbench_queries.sql`)<br>• API tổng hợp dữ liệu (`/api/analytics`, `/api/analytics/drilldown`): doanh thu, giá vốn, lợi nhuận gộp, cặp linh kiện mua kèm & chuỗi thời gian UTM<br>• **Interactive BI Dashboard** (`/admin/dashboard`) bằng Apache ECharts (theo bố cục **Light Linear Analytics** sẵn có) với 5 biểu đồ: **Biểu đồ mạng (`Network`/`Sankey`/`Chord`) cặp linh kiện hay mua kèm**, **Biên lợi nhuận danh mục**, **Phễu chuyển đổi Build PC**, **Chuỗi thời gian UTM**, **Giám sát An toàn Vận hành** (`SecurityLog`, đơn hủy `CANCELLED` bất thường & click ảo); hỗ trợ bộ lọc động, **Cross-filtering & Drill-down**<br>• Giao diện quản trị `/admin/products`, `/admin/orders` | • `prisma/seed/`, `database/workbench_queries.sql`<br>• `src/app/api/events/` *(phía lưu/tổng hợp)*, `src/app/api/analytics/`<br>• `src/app/admin/dashboard/`, `products/`, `orders/`<br>• `src/components/dashboard/` |

> **Nguyên tắc chung:** Giữ nguyên chuẩn JSON trong `src/lib/api-response.ts` (`apiSuccess` / `apiError`) và hằng số trong `src/lib/contracts.ts` (`EVENT_NAMES`, `UTM_SOURCES`, `SECURITY_EVENT_TYPES`).

### 3.1. SV1 — Backend, Services & Security
**Khu vực code chính:** `src/app/api/(auth|products|orders|build-pc|ai-advisor|payment|email)/`, `src/lib/`, `src/proxy.ts` (hoặc middleware bảo vệ route).

1. **Tầng CSDL & Tiện ích lõi:**
   - Rà soát kết nối `src/lib/prisma.ts`, chuẩn hóa định dạng tiền/mã (`TFO-...`, `TFB-...`, `TFQ-...`).
   - Hoàn thiện helper auth (`src/lib/auth.ts`), rate limit (`src/lib/rate-limit.ts`), sanitize XSS (`src/lib/security.ts`), và ghi log bảo mật (`src/lib/security-log.ts`).
2. **Nhóm API Nghiệp vụ lõi:**
   - `POST /api/auth/register`, `login`, `logout`, `GET /api/auth/me`: băm mật khẩu `bcryptjs`, ký JWT vào cookie `HttpOnly; SameSite=Strict`, chặn brute-force (`429`) khi đăng nhập sai liên tiếp và ghi `LOGIN_FAILED` / `RATE_LIMIT_EXCEEDED`.
   - `GET/POST/PATCH/DELETE /api/products` & `GET /api/products/[slug]`: lọc đa tiêu chí (category, brand, giá, socket, ramType, search), trả gợi ý linh kiện hay mua kèm từ `OrderItem`; thao tác ghi yêu cầu role `STAFF` / `ADMIN`.
   - `GET/POST /api/build-pc` & `POST /api/build-pc/auto`: kiểm tra tương thích bằng `checkPcCompatibility()` trong `src/lib/compatibility.ts`, lưu cấu hình `PcBuild` + `PcBuildItem`, sinh `shareCode` duy nhất.
   - `POST /api/ai-advisor`: gợi ý 8 linh kiện thật trong MySQL theo ngân sách/nhu cầu (gọi Gemini API nếu có key, hoặc thuật toán fallback cục bộ) và chạy qua `checkPcCompatibility()`.
   - `GET/POST/PATCH /api/orders`: validate bằng `zod`, trừ tồn kho trong `prisma.$transaction`, lưu `utmSource`/`utmCampaign`, phân quyền: `CUSTOMER` chỉ xem đơn của mình, `STAFF`/`ADMIN` cập nhật trạng thái đơn.
3. **Nhóm Dịch vụ TMĐT bắt buộc:**
   - **Báo giá PDF ký số RSA & mã QR:** `POST /api/build-pc/quotation` dùng `pdf-lib` + `@pdf-lib/fontkit` (font trong `public/fonts/Roboto-*.ttf`) tạo PDF Tiếng Việt, băm `SHA-256`, ký `RSA-2048`, nhúng QR trỏ `/verify-quote?code=TFQ-...`; `GET /api/build-pc/quotation/verify` kiểm tra tính toàn vẹn.
   - **VNPay Sandbox & Trả góp:** `POST /api/payment/vnpay/create`, `GET /api/payment/vnpay-return`, `POST /api/payment/vnpay-ipn` kiểm tra `vnp_SecureHash` (HMAC-SHA512). Nếu sai chữ ký phải từ chối cập nhật đơn và ghi `INVALID_PAYMENT_CHECKSUM` (`CRITICAL`) vào `SecurityLog`. Hỗ trợ chế độ Demo Checkout khi chưa có key sandbox.
   - **Email dịch vụ:** `POST /api/email/send` gửi qua Resend (hoặc trả HTML preview khi dev).
4. **Bảo mật & Kiểm chứng:**
   - Bảo vệ chặt `/admin/*` và `/api/analytics/*`: chưa đăng nhập trả `401`, sai role (`CUSTOMER`) trả `403` và ghi `UNAUTHORIZED_RBAC_ACCESS` vào `SecurityLog`.

---

### 3.2. SV2 — Frontend & Digital Marketing
**Khu vực code chính:** `src/app/page.tsx`, `src/app/(store)/*`, `src/app/(login|register)/`, `src/app/(robots.ts|sitemap.ts)`, `src/components/(layout|store|build-pc|checkout|map|emails|ui)/`, `src/lib/tracker.ts`.

1. **Thay thế các trang khung chờ bằng UI Responsive hoàn chỉnh (giữ đồng bộ Light Precision Tech Lab `#F6F7FB` + `#FFFFFF` + `#2563EB`):**
   - **Trang chủ (`/`):** Giữ tinh thần tối giản kiểu Apple/Linear, hiển thị linh kiện nổi bật theo 8 danh mục (`public/images/products/*.jpg` bằng `<Image />`), lối vào Build PC Studio.
   - **Cửa hàng (`/products` & `/products/[slug]`):** Bộ lọc đa tiêu chí, chi tiết thông số kỹ thuật (`ProductSpec`), đánh giá sao, sản phẩm hay mua kèm.
   - **Build PC Studio (`/build-pc` & `/build-pc/[shareCode]`):** Chọn 8 slot linh kiện, nút "Chỉ hiện tương thích", thanh công suất PSU (`≥ 1.25× TDP`), badge phân khúc (`GAMING`/`WORKSTATION`/`OFFICE`), popup AI Advisor, nút xuất PDF ký số, nút **Chia sẻ cấu hình** & **Clone / Mua cả bộ**.
   - **Giỏ hàng & Checkout (`/cart`, `/checkout`, `/orders`, `/verify-quote`, `/login`, `/register`):**
     - `/cart`: tăng/giảm số lượng, banner & voucher Remarketing theo phân khúc cấu hình, nút xem trước `RemarketingEmail`.
     - `/checkout`: nhúng bản đồ **Leaflet/OpenStreetMap** chọn điểm giao hàng và tính phí ship theo khoảng cách Haversine, bảng tính **Trả góp 3/6/9/12 tháng**, chọn thanh toán VNPay Sandbox / COD, xem Email xác nhận đơn.
     - `/orders`: trang khách hàng xem lại lịch sử đơn và trạng thái giao nhận.
     - `/verify-quote`: đọc `?code=` từ QR hoặc nhập mã để kiểm chứng chữ ký số RSA.
2. **Tối ưu Technical & On-page SEO (theo PDF):**
   - Dùng `generateMetadata()` cho title, description, Open Graph trên từng trang sản phẩm.
   - Hoàn thiện `src/app/sitemap.ts` (truy vấn thêm slug sản phẩm động từ MySQL) và `src/app/robots.ts`.
   - Nhúng **Schema Markup JSON-LD** (`Product`, `AggregateRating`, `BreadcrumbList`) trong `/products/[slug]`.
   - Đo và chụp ảnh kết quả **Google Lighthouse** (Performance, Accessibility, Best Practices, SEO) đưa vào Chương 5 báo cáo.
3. **Hệ thống Tracking sự kiện, UTM & Tiếp thị số:**
   - Tạo `RouteTracker` + `src/lib/tracker.ts`: tự đọc & lưu `utm_source`, `utm_campaign` vào `sessionStorage`/cookie, gửi sự kiện chuẩn `EVENT_NAMES` lên `POST /api/events` tại các điểm: `page_view`, `product_view`, `build_pc_start`, `build_pc_complete`, `add_to_cart`, `begin_checkout`, `purchase`.
   - Gắn link chia sẻ `/build-pc/[shareCode]?utm_source=user_share` để đo lượt click, lượt clone và đơn hàng sinh ra từ người dùng.
   - Thiết kế tối thiểu 2 mẫu React Email (`OrderConfirmEmail`, `RemarketingEmail`) trong `src/components/emails/`.

---

### 3.3. SV3 — Data & Interactive Dashboard
**Khu vực code chính:** `prisma/seed/`, `src/app/api/events/`, `src/app/api/analytics/`, `src/app/admin/(dashboard|products|orders)/`, `src/components/dashboard/`.

1. **Xây dựng bộ Dữ liệu mẫu chuẩn mực (`prisma/seed/seed.ts`) — BẮT BUỘC ĐẠT ĐỊNH MỨC PDF:**
   - **Sản phẩm:** **50–100 sản phẩm** (khuyến nghị 64 SP chia đều 8 danh mục × 8 món, đầy đủ `ProductSpec` tương thích thật, `costPrice` và `salePrice` hợp lý).
   - **Giao dịch:** **200–500 đơn hàng** (`Order`, `OrderItem`, `Payment`) phân bổ theo chuỗi thời gian **3–6 tháng** (đủ các trạng thái `DELIVERED`, `SHIPPED`, `CONFIRMED`, `CANCELLED`; đủ `VNPAY`, `COD`, `INSTALLMENT`; đủ 5 kênh `UTM_SOURCES`).
   - **Hành vi & Bảo mật:** Dữ liệu `EventLog` mô phỏng đủ các bước phễu chuyển đổi (có tỷ lệ rơi tự nhiên giữa các bước, không phẳng 100%) và `SecurityLog` đủ 4 loại cảnh báo (`LOGIN_FAILED`, `RATE_LIMIT_EXCEEDED`, `INVALID_PAYMENT_CHECKSUM`, `UNAUTHORIZED_RBAC_ACCESS`, `VALIDATION_ERROR`).
   - Chạy `database/workbench_queries.sql` để xuất số liệu thống kê mô tả đưa vào Chương 3 báo cáo.
2. **Xây dựng Pipeline / API Tổng hợp (`POST /api/events`, `GET /api/analytics`, `GET /api/analytics/drilldown`):**
   - `POST /api/events`: validate payload, lưu `EventLog` kèm `sessionId`, `utmSource`, `deviceType`.
   - `GET /api/analytics`: hỗ trợ query `range` (`7d`/`30d`/`90d`/`180d`), `category`, `utmSource`, `severity`; tính KPI (kèm `% delta` so với kỳ trước), bảng `categoryPerformance`, cặp sản phẩm mua kèm `marketBasket` (nodes & edges), `funnel`, `timeSeries` theo UTM, và phát hiện **đơn hủy bất thường / click ảo**.
   - `GET /api/analytics/drilldown`: trả chi tiết doanh số từng SKU thuộc danh mục đang chọn.
3. **Hoàn thiện Interactive Dashboard (`/admin/dashboard` & `echarts-box.tsx`):**
   - Thay thế phần khung wireframe trong `src/components/dashboard/dashboard-skeleton.tsx` bằng **Apache ECharts (`echarts`)** kết nối API thật, giữ nguyên giao diện **Light Linear Analytics** (nền thẻ trắng `#FFFFFF`, khay biểu đồ `#F8FAFC`, phối màu chính Cobalt `#2563EB` & Cam Đồng `#EA580C`, semantic Emerald/Amber/Rose cho `SecurityLog`) và bố cục Cockpit gồm **4 KPI Cards + 5 Biểu đồ bắt buộc**:
     1. **Biểu đồ mạng (`Network` / `Sankey` / `Chord`)** các cặp linh kiện hay được mua kèm nhau.
     2. **Biểu đồ kết hợp (`Bar + Line`)** doanh thu, giá vốn & biên lợi nhuận theo danh mục.
     3. **Biểu đồ Phễu (`Funnel`)** tỷ lệ chuyển đổi từ Build PC Studio đến Mua hàng.
     4. **Biểu đồ Chuỗi thời gian (`Time-series`)** doanh thu / đơn hàng theo 5 kênh UTM.
     5. **Giám sát An toàn Vận hành (`Security Ops`)**: biểu đồ mức độ + bảng `SecurityLog` + cảnh báo đơn hủy bất thường / click ảo.
   - Bắt buộc có **Bộ lọc động**, **Cross-filtering** (click vào cột danh mục hoặc kênh UTM để lọc các biểu đồ khác), **Drill-down** xem SKU chi tiết và **Tooltip đa chiều**.
   - Hoàn thiện giao diện quản trị `/admin/products` và `/admin/orders` cho `STAFF`/`ADMIN`.

---

## 4. Quy Trình Ghép Code (Lắp Ráp Về `main`) & Báo Cáo

### 4.1. Thứ tự ghép nhánh (do Nhóm trưởng thực hiện)
1. **Đợt 1 (Nền tảng & Dữ liệu):** Merge **SV1** (Auth, Products, Orders, Build PC API) + phần `prisma/seed/seed.ts` của **SV3** lên `main`.
2. **Đợt 2 (Giao diện & Tracking):** **SV2** kéo `main` mới nhất về nhánh mình (`git pull origin main`), nối UI vào API của SV1, kiểm tra tracking `/api/events`, rồi tạo PR merge vào `main`.
3. **Đợt 3 (BI Dashboard & Kiểm thử toàn diện):** **SV3** kéo `main` mới nhất về, nối ECharts với dữ liệu thật, kiểm tra Cross-filtering & Drill-down, rồi tạo PR merge vào `main`.

Mỗi lần merge vào `main`, người lắp ráp bắt buộc chạy kiểm tra không lỗi:
```powershell
npm.cmd install
npm.cmd run db:generate
npx.cmd next typegen
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
```

### 4.2. Phân công viết Báo cáo (8 Chương ≥ 40 trang, chuẩn IEEE) & Chuẩn bị Demo
- **SV1:** Chương 3 (Mô hình TMĐT, Kiến trúc, ERD 12 bảng, Thuật toán tương thích/RSA/VNPay), Chương 4 (Backend, Dịch vụ & Bảo mật), Chương 7 (Kiểm thử bảo mật, độ trễ API).
- **SV2:** Chương 1 & 2 (Giới thiệu đề tài, Chuỗi giá trị, Lý thuyết), Chương 4 (Giao diện UI/UX Responsive), Chương 5 (Technical SEO, Schema Markup, ảnh Google Lighthouse, UTM/Remarketing/Email).
- **SV3:** Chương 3 (Nguồn dữ liệu & Thống kê mô tả), Chương 6 (Pipeline phân tích & Interactive Dashboard 5 biểu đồ), Chương 7 (Nhận xét ý nghĩa kinh doanh từ Dashboard, ghép kịch bản Demo đầu–cuối & quay **1 Video Demo HD dự phòng**).
- **Cả nhóm:** Chương 8 (Tài liệu tham khảo chuẩn **IEEE**) và rà soát chống đạo văn theo Quy định nhà trường (`QĐ 1047/QĐ-ĐHCNKT`).
