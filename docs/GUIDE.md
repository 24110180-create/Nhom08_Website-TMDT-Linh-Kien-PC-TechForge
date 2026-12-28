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
**Khu vực code chính:** `src/app/api/(auth|products|orders|build-pc|ai-advisor|payment|email)/`, `src/lib/`, `src/proxy.ts` (hoặc helper guard RBAC trong từng route).

1. **Xây dựng tầng Tiện ích Lõi (`src/lib/`) — Làm trước tiên:**
   - **`src/lib/prisma.ts`:** Giữ nguyên singleton `PrismaMariaDb`, đảm bảo mọi thao tác ghi đơn/tồn kho đều chạy trong `prisma.$transaction(async (tx) => ...)`.
   - **`src/lib/auth.ts`:** Ký/giải mã JWT (`jsonwebtoken`) lưu cookie `techforge_token` với cờ `HttpOnly; SameSite=Lax; Path=/` (`Secure` ở production). Viết sẵn 2 helper dùng chung cho mọi API: `getCurrentUser(req)` và `requireRole(req, ["ADMIN", "STAFF"])` (nếu thiếu token trả `apiUnauthorized()`, sai quyền trả `apiForbidden()` **kèm ghi `UNAUTHORIZED_RBAC_ACCESS` vào `SecurityLog`**).
   - **`src/lib/rate-limit.ts`:** Tích hợp `@upstash/ratelimit` (khi có biến `UPSTASH_REDIS_*` trong `.env`) và **fallback Map in-memory sliding-window** theo IP (khi dev local chưa cấu hình Redis). Áp cho `/api/auth/login` (VD: tối đa 5 lần/phút) và `/api/events` (chống spam click ảo).
   - **`src/lib/security.ts` & `src/lib/security-log.ts`:** Hàm sanitize input text chống XSS, kiểm tra `Origin`/`Referer` cho các mutation request, chuẩn hóa format mã (`TFO-YYYYMMDD-XXXX`, `TFB-...`, `TFQ-...`), và helper `recordSecurityEvent({ type, severity, ipAddress, userAgent, path, detail })` bắt try/catch an toàn để không làm sập API chính.
2. **Nhóm API Nghiệp vụ Lõi (chuẩn hóa JSON qua `src/lib/api-response.ts`):**
   - **Auth (`/api/auth/register`, `login`, `logout`, `me`):** Validate bằng `zod` (`apiValidationError()` khi sai), hash mật khẩu `bcryptjs` (salt rounds `10`), kiểm tra rate limit trước khi verify mật khẩu; sai mật khẩu ghi `LOGIN_FAILED` (`MEDIUM`), vượt ngưỡng ghi `RATE_LIMIT_EXCEEDED` (`HIGH`, status `429`).
   - **Products (`/api/products` & `/api/products/[slug]`):** Hỗ trợ lọc đa tiêu chí (`category`, `brand`, `minPrice`, `maxPrice`, `socket`, `ramType`, `search`, `sort`, `page`, `limit`), join `ProductSpec`. Với `GET /api/products/[slug]`, truy vấn thêm top linh kiện hay mua kèm từ `OrderItem` để SV2 hiển thị gợi ý chéo. Các method `POST`/`PATCH`/`DELETE` bắt buộc `STAFF` hoặc `ADMIN`.
   - **Build PC (`/api/build-pc`, `/api/build-pc/[shareCode]`, `/api/build-pc/auto`):** Nhận danh sách linh kiện, query thông số `ProductSpec` thật từ MySQL rồi gọi **`checkPcCompatibility()`** trong `src/lib/compatibility.ts` (không viết lại logic tương thích chỗ khác). Lưu cấu hình vào `PcBuild` + `PcBuildItem`, sinh `shareCode` ngắn gọn (nanoid/crypto) để chia sẻ link.
   - **AI Advisor (`/api/ai-advisor`):** Nhận `{ budgetVnd, purpose, preference }`. Nếu có `GEMINI_API_KEY`, gửi prompt kèm danh sách linh kiện rút gọn từ MySQL để Gemini chọn mã SKU thật (tránh AI bịa tên sản phẩm không có trong kho); nếu không có key hoặc lỗi mạng, chạy **thuật toán fallback cục bộ** phân bổ ngân sách theo tỷ lệ (`VGA ~35-40%`, `CPU ~20%`, `Mainboard ~12%`, `RAM/SSD/PSU/Case/Cooler`), sau đó chạy qua `checkPcCompatibility()` trước khi trả về.
   - **Orders (`/api/orders`, `/api/orders/[id]`):** Validate payload bằng `zod`; bên trong `prisma.$transaction`, kiểm tra và **trừ tồn kho nguyên tử** (`updateMany` với điều kiện `stockQty >= item.quantity`, nếu cập nhật 0 dòng thì throw `CONFLICT` rollback toàn bộ giao dịch để không bao giờ âm kho!). Lưu kèm `utmSource`, `utmCampaign`, `shippingFee`, `installmentMonths`. Phân quyền: `CUSTOMER` chỉ xem/tạo đơn của mình; `STAFF`/`ADMIN` được cập nhật trạng thái (`PENDING` → `CONFIRMED` → `SHIPPED` → `DELIVERED` / `CANCELLED`).
3. **Nhóm Dịch vụ TMĐT Nâng cao (Điểm cộng lớn khi bảo vệ):**
   - **Xuất báo giá PDF Tiếng Việt ký số RSA-2048 & mã QR (`POST /api/build-pc/quotation` & `GET /api/build-pc/quotation/verify`):**
     - Dùng `pdf-lib` + `@pdf-lib/fontkit` nạp font Unicode từ `public/fonts/Roboto-Regular.ttf` và `Roboto-Bold.ttf` để hiển thị tiếng Việt có dấu sắc nét (không lỗi font ô vuông).
     - Chuẩn hóa JSON payload báo giá, băm `SHA-256` (`docHashSha256`) và ký bằng `RSA-2048` (`node:crypto`, dùng key từ env hoặc auto-generate keypair demo lưu ổn định khi dev).
     - Dùng `qrcode` tạo ảnh PNG QR trỏ thẳng tới `${NEXT_PUBLIC_APP_URL}/verify-quote?code=TFQ-...` và nhúng lên góc phải PDF.
     - API `/verify` đối chiếu `verifyCode`, tính lại hash & gọi `crypto.verify()` trả kết quả hợp lệ/bị chỉnh sửa.
   - **VNPay Sandbox & Trả góp (`POST /api/payment/vnpay/create`, `GET /api/payment/vnpay-return`, `POST /api/payment/vnpay-ipn`):**
     - Sắp xếp toàn bộ tham số `vnp_*` theo thứ tự chữ cái A–Z, ký `HMAC-SHA512` bằng `VNPAY_HASH_SECRET`.
     - Khi nhận Return/IPN: kiểm tra `vnp_SecureHash` **và** kiểm tra số tiền (`Number(vnp_Amount) / 100 === order.totalAmount`) **và** tránh xử lý lặp đơn đã thanh toán. Nếu `vnp_SecureHash` không khớp: từ chối cập nhật `Order`/`Payment`, trả mã lỗi chuẩn và **ghi ngay `INVALID_PAYMENT_CHECKSUM` (`CRITICAL`) vào `SecurityLog`**.
     - Khi chưa cấu hình key VNPay Sandbox thật, cung cấp chế độ mô phỏng thanh toán an toàn (`mode=demo`) để cả nhóm demo mượt mà offline.
   - **Email & Khoảng cách giao hàng:** Hàm tính khoảng cách Haversine giữa tọa độ kho (`10.8506, 106.7719` — Thủ Đức/TP.HCM) và tọa độ khách chọn trên bản đồ để kiểm tra/tính lại `shippingFee` phía server (không tin số phí ship client gửi lên!). API `/api/email/send` gửi qua Resend khi có `RESEND_API_KEY`, hoặc trả HTML preview khi dev.
4. **Checklist Tự kiểm thử Pro của SV1 trước khi tạo PR:**
   - Gọi API `/api/analytics` không cookie → nhận `401`; đăng nhập bằng `customer@techforge.vn` rồi gọi → nhận `403` + kiểm tra thấy dòng `UNAUTHORIZED_RBAC_ACCESS` trong `SecurityLog`.
   - Gửi sai `vnp_SecureHash` tới `/api/payment/vnpay-return` → nhận lỗi + thấy log `INVALID_PAYMENT_CHECKSUM` (`CRITICAL`).
   - Đặt vượt quá `stockQty` → trả `409 CONFLICT`, tồn kho trong DB giữ nguyên.
   - Xuất PDF mở thử bằng Chrome đọc chuẩn tiếng Việt, quét/mở link QR ra đúng trạng thái xác thực hợp lệ.

---

### 3.2. SV2 — Frontend & Digital Marketing
**Khu vực code chính:** `src/app/page.tsx`, `src/app/(store)/*`, `src/app/(login|register)/`, `src/app/(robots.ts|sitemap.ts)`, `src/components/(layout|store|build-pc|checkout|map|emails|ui)/`, `src/lib/tracker.ts`.

1. **Quy chuẩn giao diện & UX Pro (khi thay thế 13 trang khung chờ):**
   - **Giữ đồng nhất hệ màu Light Precision Tech Lab:** Nền `#F6F7FB`, thẻ trắng `#FFFFFF`, khay phụ `#F8FAFC`/`#EEF1F7`, chữ `#0F172A`, nút chính `bg-slate-900 text-white hover:bg-blue-600`, điểm nhấn **Cobalt `#2563EB`** & **Cam Đồng `#EA580C`**.
   - **Format dữ liệu chuẩn:** Mọi giá tiền dùng `new Intl.NumberFormat("vi-VN").format(price) + " ₫"` kèm class `tabular-nums` để cột giá thẳng hàng; luôn có **Loading Skeleton** (khớp hình dáng thẻ), **Empty State** đẹp có nút quay lại/đặt lại bộ lọc, và thông báo lỗi inline rõ ràng (tuyệt đối không dùng `alert()`).
   - **Đảm bảo build Next.js 16 sạch:** Dùng `<Image />` của `next/image` (ảnh sản phẩm sẵn trong `public/images/products/*.jpg`), bọc mọi component có `useSearchParams()` / `usePathname()` trong `<Suspense>`, và import bản đồ Leaflet qua `dynamic(() => import(...), { ssr: false })` để không lỗi `window is not defined`.
2. **Chi tiết từng màn hình cần hoàn thiện:**
   - **Trang chủ (`src/app/page.tsx`):** Giữ layout Editorial tối giản, thay bảng lộ trình khung chờ bằng **Sản phẩm nổi bật / Flash Deal từ MySQL**, lối vào nhanh 8 danh mục, khu vực **"Cấu hình gợi ý theo nhu cầu"** (Gaming / Workstation / Office) dẫn sang `/build-pc`.
   - **Cửa hàng (`/products` & `/products/[slug]`):** Thanh lọc đa tiêu chí (Danh mục, Hãng, Khoảng giá, Socket, Chuẩn RAM, Từ khóa có debounce `300ms`), sắp xếp (mới nhất, giá tăng/giảm), phân trang. Ở `/products/[slug]`: hiển thị ảnh lớn, thông số kỹ thuật từ `ProductSpec` dạng bảng sạch, nút Thêm giỏ hàng + **Nút "Dùng trong Build PC"**, và dải **"Linh kiện thường mua kèm"** gọi từ API của SV1.
   - **Build PC Studio (`/build-pc` & `/build-pc/[shareCode]`):**
     - Bố cục 2 cột (Desktop) / 1 cột (Mobile): Trái là **8 slot linh kiện (`CPU`..`COOLER`)** kèm modal/drawer chọn linh kiện có toggle **"Chỉ hiện linh kiện tương thích"**; Phải là **Bảng tổng kết cấu hình sticky** hiển thị tổng tiền, **thanh đo công suất PSU (`estimatedWatt` vs `psuWattage`, cảnh báo đỏ nếu < 1.25×)**, badge phân khúc (`GAMING`/`WORKSTATION`/`OFFICE`), cảnh báo lỗi tương thích chi tiết từ `checkPcCompatibility()`.
     - Tích hợp **AI Advisor** (nhập ngân sách & nhu cầu → tự điền 8 slot), nút **Lưu & Chia sẻ cấu hình** (tạo URL `/build-pc/[shareCode]?utm_source=user_share` có nút Copy link), nút **Xuất báo giá PDF ký số** (tải trực tiếp file `.pdf`), và nút **Mua trọn bộ** (đẩy 8 món vào giỏ hàng). Ở `/build-pc/[shareCode]`: cho phép người xem **Clone về Build PC của tôi** hoặc **Mua ngay cả bộ**.
   - **Giỏ hàng & Checkout (`/cart`, `/checkout`, `/orders`, `/verify-quote`, `/login`, `/register`):**
     - `/cart`: cập nhật số lượng tức thì, xóa món, hiển thị **Banner & Mã giảm giá Remarketing** tự nhận diện theo phân khúc cấu hình khách vừa Build (VD: giảm riêng cho Gaming/Workstation) + nút xem trước mẫu `RemarketingEmail`.
     - `/checkout`: form địa chỉ + nhúng **Bản đồ Leaflet/OSM** (click chọn ghim tọa độ tự tính khoảng cách & phí ship), chọn phương thức **COD / VNPay Sandbox / Trả góp (bảng tính minh bạch 3/6/9/12 tháng)**, hiển thị kết quả trả về từ VNPay Return và nút xem trước `OrderConfirmEmail`.
     - `/orders`: lịch sử đơn hàng của khách đang đăng nhập, timeline trạng thái đơn, chi tiết thanh toán.
     - `/verify-quote`: tự đọc `?code=TFQ-...` từ mã QR khi quét hoặc cho nhập mã thủ công, hiển thị thẻ chứng nhận xanh/đỏ về tính toàn vẹn `SHA-256` & chữ ký số `RSA`.
3. **Technical SEO & Digital Marketing (Trọng tâm chấm điểm TMĐT):**
   - **Technical SEO:**
     - `generateMetadata()` động trên `/products`, `/products/[slug]`, `/build-pc/[shareCode]` (đủ `title`, `description`, `openGraph`, `alternates.canonical`).
     - `src/app/sitemap.ts`: truy vấn Prisma lấy danh sách `slug` sản phẩm & `shareCode` cấu hình công khai xuất XML chuẩn; `src/app/robots.ts`: cho phép index cửa hàng & `/build-pc`, chặn `/admin/`, `/api/`, `/checkout`, `/cart`.
     - **Schema Markup JSON-LD** (`<script type="application/ld+json">`) trong `/products/[slug]`: đủ `Product`, `Offer` (giá VND, `InStock`), `AggregateRating` (hiển thị sao trên Google), `BreadcrumbList`.
   - **Event & UTM Tracking (`src/lib/tracker.ts` + `RouteTracker` gắn trong `layout.tsx`):**
     - Khi user vào bất kỳ trang nào có `?utm_source=...&utm_campaign=...`, tự động lưu vào `sessionStorage`/cookie để không bị mất khi chuyển trang tới `/checkout`.
     - Sinh `sessionId` ổn định và bắn `POST /api/events` (dùng `navigator.sendBeacon` hoặc `fetch` `keepalive: true`) cho đủ 7 sự kiện chuẩn `EVENT_NAMES`: `page_view`, `product_view`, `build_pc_start`, `build_pc_complete`, `add_to_cart`, `begin_checkout`, `purchase`.
   - **Email HTML (`@react-email/components`):** Hoàn thiện `OrderConfirmEmail` và `RemarketingEmail` trong `src/components/emails/` với giao diện sáng chuyên nghiệp, có nút CTA quay lại giỏ hàng/cấu hình gắn `?utm_source=email_remarketing`.
4. **Checklist Tự kiểm thử Pro của SV2 trước khi tạo PR:**
   - Mở Chrome DevTools kiểm tra toàn bộ luồng trên cả **Mobile (`375px`)** và **Desktop (`1440px`)** không tràn ngang (`overflow-x`).
   - Chạy **Google Lighthouse** trên `/` và `/products/[slug]` (đạt mục tiêu SEO & Accessibility ≥ 90) và chụp ảnh màn hình lưu lại cho Chương 5 báo cáo.
   - Mở Network tab kiểm tra `POST /api/events` gửi đúng payload `EVENT_NAMES` & `utmSource` khi đi hết 5 chặng; mở `/products/[slug]` View Source thấy thẻ `application/ld+json`.

---

### 3.3. SV3 — Data & Interactive Dashboard
**Khu vực code chính:** `prisma/seed/`, `src/app/api/events/`, `src/app/api/analytics/`, `src/app/admin/(dashboard|products|orders)/`, `src/components/dashboard/`.

1. **Thiết kế Bộ Dữ liệu Mẫu Chân Thực (`prisma/seed/seed.ts`) — BẮT BUỘC ĐẠT ĐỊNH MỨC PDF:**
   - **Lưu ý độ chân thực (không tạo dữ liệu giả phẳng lì):** Dùng hàm tạo dữ liệu có phân phối tự nhiên (ví dụ tăng dần nhẹ qua 6 tháng, cuối tuần cao hơn ngày thường) để biểu đồ lên báo cáo trông như hệ thống vận hành thật:
   - **Sản phẩm (64+ sản phẩm, đạt chuẩn 50–100 SP):** Chia đều 8 danh mục (`CPU`, `MAINBOARD`, `RAM`, `VGA`, `SSD`, `PSU`, `CASE`, `COOLER`), mỗi danh mục 8 sản phẩm thật trên thị trường (Socket `AM5` / `LGA1700` / `LGA1851`, RAM `DDR4` / `DDR5`, chiều dài VGA `240–340mm`, công suất PSU `550W–1000W`) để thuật toán `checkPcCompatibility()` lắp được nhiều cấu hình thật. Thiết lập `costPrice` và `salePrice` hợp lý theo đặc thù ngành (VGA/CPU biên mỏng ~10–15%; RAM/SSD ~18–22%; PSU/Case/Cooler biên cao ~24–32%).
   - **Tài khoản Demo (tối thiểu 3 role + 15–20 khách hàng):** Đảm bảo có đủ 3 tài khoản test chuẩn (`admin@techforge.vn`, `staff@techforge.vn`, `customer@techforge.vn` — mật khẩu hash bằng `bcryptjs` `123456`) để cả nhóm demo phân quyền.
   - **Giao dịch (300–400 đơn hàng trong 3–6 tháng, đạt chuẩn 200–500 bản ghi):**
     - Tạo đủ `Order`, `OrderItem`, `Payment`, `PcBuild`, `Quotation`.
     - **Cặp mua kèm có quy luật (cho Biểu đồ Network/Sankey):** Khi sinh đơn hàng dạng Build PC / nâng cấp, ghép đúng cặp linh kiện tương thích (VD: `Ryzen 7 + B650 + DDR5 + RTX 4070 + PSU 750W`, hoặc `Core i5 + B760 + DDR4 + RTX 4060`) để các cạnh liên kết trên biểu đồ Network thể hiện trọng số đậm/nhạt rõ rệt.
     - Trạng thái đơn: ~70% `DELIVERED`, ~10% `SHIPPED`, ~8% `CONFIRMED`, ~12% `CANCELLED` (cài có chủ đích **1 đợt tăng đột biến `CANCELLED` bất thường** trong 1 tuần gần đây hoặc ở 1 kênh UTM để thuật toán Anomaly Detection phát hiện được!).
     - Phân bổ đủ 5 kênh `UTM_SOURCES` (`seo_organic`, `user_share`, `social_ads`, `email_remarketing`, `direct`) và đủ phương thức (`VNPAY`, `COD`, `INSTALLMENT`).
   - **Hành vi & Bảo mật (`EventLog` & `SecurityLog`):**
     - Sinh 1.500–2.500 dòng `EventLog` trải 6 tháng sao cho phễu có tỷ lệ rơi tự nhiên (`build_pc_start` 100% → `build_pc_complete` ~74% → `add_to_cart` ~54% → `begin_checkout` ~38% → `purchase` ~26%), kèm 1 cụm spam click ảo từ cùng `sessionId`/`ip` để hệ thống cảnh báo.
     - Sinh 25–40 dòng `SecurityLog` đủ 5 loại `SECURITY_EVENT_TYPES`: `INVALID_PAYMENT_CHECKSUM` (`CRITICAL`), `UNAUTHORIZED_RBAC_ACCESS` (`HIGH`), `RATE_LIMIT_EXCEEDED` (`HIGH`), `LOGIN_FAILED` (`MEDIUM`), `VALIDATION_ERROR` (`LOW`).
2. **Xây dựng Pipeline / API Tổng hợp (`src/app/api/events/` & `src/app/api/analytics/`):**
   - **`POST /api/events`:** Validate bằng `zod` (khớp `EVENT_NAMES` & `UTM_SOURCES`), chống spam đơn giản, lưu `EventLog` kèm `sessionId`, `utmSource`, `deviceType`, `metadata`.
   - **`GET /api/analytics`:** **Bắt buộc gọi `requireRole(req, ["ADMIN"])` đầu hàm** (trả `401`/`403` + ghi `UNAUTHORIZED_RBAC_ACCESS` nếu không phải `ADMIN`). Nhận query `range` (`7d`/`30d`/`90d`/`180d`), `category`, `utmSource`, `severity`. Tính toán và trả về:
     - `kpis`: `totalRevenue`, `netProfit`, `profitMarginPct`, `buildConversionPct`, `securityAlertCount`, kèm **`deltaPct` so sánh với kỳ trước liền kề**.
     - `marketBasket`: `nodes` (sản phẩm/nhóm hàng) & `links` (cặp mua kèm từ `OrderItem` có `pairCount` và `supportPct`).
     - `categoryPerformance`: mảng 8 danh mục gồm `revenue`, `cost`, `profit`, `marginPct`, `unitsSold`.
     - `funnel`: số lượng & tỷ lệ chuyển đổi qua 5 bước (`build_pc_start` → `purchase`).
     - `timeSeries`: chuỗi ngày/tháng tách từng kênh UTM.
     - `securityOps`: phân bố theo `severity`, danh sách `SecurityLog` mới nhất, và bảng **Cảnh báo bất thường** (`abnormalCancellations` khi tỷ lệ hủy vượt ngưỡng, `clickFraudAlerts` khi 1 phiên/IP phát sinh event bất thường).
   - **`GET /api/analytics/drilldown`:** Cũng bảo vệ bằng `ADMIN`, nhận `category` & `range`, trả chi tiết từng SKU bán ra (tên SP, SKU, số lượng, doanh thu, giá vốn, lợi nhuận gộp, biên `%`) khi người dùng click vào cột danh mục.
3. **Hoàn thiện Interactive Dashboard & Trang Quản trị (`/admin/*`):**
   - **Wrapper `src/components/dashboard/echarts-box.tsx`:** Khởi tạo `echarts.init(...)`, gắn **`ResizeObserver`** tự co giãn khi đổi cửa sổ, cleanup `chart.dispose()` trong `useEffect` để không leak memory, và hỗ trợ prop `onChartClick` để bắt tương tác click từ người dùng.
   - **Kết nối `DashboardSkeleton` / `DashboardClient` tại `/admin/dashboard`:** Giữ nguyên ngôn ngữ thiết kế **Light Linear Analytics** hiện có trên `main` (thẻ trắng `#FFFFFF`, khay biểu đồ `#F8FAFC`, phối màu chính Cobalt `#2563EB` & Cam Đồng `#EA580C`, semantic Emerald/Amber/Rose cho `SecurityLog`) với **4 KPI Cards + 5 Biểu đồ bắt buộc**:
     1. **Biểu đồ mạng (`Network` / `Sankey` / `Chord`)** cho phép chuyển đổi mượt giữa 3 chế độ ngay trên header thẻ.
     2. **Biểu đồ kết hợp (`Bar + Line`)** Doanh thu & Lợi nhuận (Bar) + Biên lợi nhuận `%` (Line) theo 8 danh mục.
     3. **Biểu đồ Phễu (`Funnel`)** tỷ lệ chuyển đổi từ Build PC Studio đến Mua hàng.
     4. **Biểu đồ Chuỗi thời gian (`Multi-line Area`)** doanh thu / đơn hàng theo 5 kênh UTM.
     5. **Giám sát An toàn Vận hành (`Security Ops`)**: biểu đồ phân bố mức độ + bảng `SecurityLog` + thẻ cảnh báo đơn hủy `CANCELLED` bất thường & click ảo.
   - **Tương tác Pro bắt buộc:** Bộ lọc động (`range`, `category`, `utmSource`) cập nhật đồng bộ KPI + cả 5 biểu đồ; **Cross-filtering** (click vào node/cột danh mục hoặc legend kênh UTM tự động lọc lại toàn dashboard); **Drill-down** (click cột danh mục mở bảng/drawer chi tiết từng SKU); và **Tooltip đa chiều** format tiền VNĐ + `%`.
   - **Hoàn thiện `/admin/products` & `/admin/orders`:** Cho phép `STAFF`/`ADMIN` thêm/sửa sản phẩm, chỉnh tồn kho/giá vốn, và duyệt cập nhật trạng thái đơn hàng.
4. **Checklist Tự kiểm thử Pro của SV3 trước khi tạo PR:**
   - Chạy `npx.cmd tsx prisma/seed/seed.ts` (hoặc `npm.cmd run db:seed`) → mở `database/workbench_queries.sql` chạy kiểm tra thấy đủ 12 bảng, 64+ SP, 200–500 đơn trải 3–6 tháng.
   - Đăng nhập `admin@techforge.vn` vào `/admin/dashboard`: đổi bộ lọc `7d` / `30d` / `180d`, click cột `VGA` thấy toàn dashboard cross-filter và hiện bảng drill-down các mã VGA thật; không có lỗi console hay biểu đồ bị tràn khung trên mobile/desktop.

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
