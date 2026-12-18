# Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge

Đồ án Thương mại Điện tử (Đề tài A-3) — **TechForge PC**: Hệ thống TMĐT chuyên doanh linh kiện PC & thiết bị công nghệ tích hợp **Build PC Studio** kiểm tra tương thích phần cứng thời gian thực, **Trợ lý AI Advisor**, **Báo giá PDF Tiếng Việt ký số RSA/SHA-256 + QR**, **Checkout bản đồ Leaflet/OSM + VNPay Sandbox + Trả góp**, **Email Resend**, và **Admin BI Dashboard (Apache ECharts)**.

---

## 1. Kiến trúc & Công nghệ chính
- **Framework:** Next.js 16 (App Router, Turbopack, TypeScript, `src/`)
- **Giao diện:** Tailwind CSS v4, `shadcn/ui`, Framer Motion, Lucide React (Dark Tech / Gaming theme)
- **Database & ORM:** MySQL 8.0 + Prisma ORM 7 (`@prisma/adapter-mariadb`, 12 bảng chuẩn hóa, có sẵn file SQL dump trong `database/`)
- **Bảo mật & Rate Limiting:** `bcryptjs`, `jsonwebtoken` (JWT `HttpOnly`, `SameSite=Strict`), RBAC (`CUSTOMER`/`STAFF`/`ADMIN`), Upstash Redis (`@upstash/ratelimit`, fallback in-memory), CSRF Origin check & XSS sanitization
- **Build PC & AI:** `checkPcCompatibility`, `autoBuildByBudget`, Gemini API Advisor (fallback phân tích tiếng Việt cục bộ)
- **Báo giá ký số:** `pdf-lib` + `@pdf-lib/fontkit` (font `Roboto` Unicode Tiếng Việt), `SHA-256`, `RSA-2048`, `qrcode`
- **Thanh toán, Bản đồ & Email:** VNPay Sandbox (`HMAC-SHA512`), Leaflet + OpenStreetMap (Haversine), Resend + React Email
- **Analytics BI:** Apache ECharts (`echarts`) với 5 biểu đồ tương tác (Cross-filtering & Drill-down SKU)

---

## 2. Hướng dẫn Cài đặt & Chạy Local

### Bước 1: Cài đặt dependencies
```bash
npm install
```

### Bước 2: Cấu hình biến môi trường `.env`
Sao chép từ `.env.example` sang `.env` và điền thông số:

```bash
cp .env.example .env
```

| Biến môi trường | Bắt buộc | Mô tả |
|---|---|---|
| `DATABASE_URL` | Có | Chuỗi kết nối MySQL 8.0 (`mysql://root:password@localhost:3306/techforge_pc`) |
| `NEXT_PUBLIC_APP_URL` | Có | URL gốc ứng dụng (`http://localhost:3000` hoặc domain Vercel) |
| `JWT_SECRET` | Có (Prod) | Khóa bí mật ký JWT (tối thiểu 32–64 ký tự ngẫu nhiên) |
| `JWT_EXPIRES_IN` | Không | Thời hạn token (mặc định `7d`) |
| `UPSTASH_REDIS_REST_URL` | Không | URL Upstash Redis; nếu bỏ trống hệ thống tự fallback in-memory |
| `UPSTASH_REDIS_REST_TOKEN` | Không | Token Upstash Redis |
| `VNPAY_TMN_CODE` | Không | Mã website VNPay Sandbox; nếu bỏ trống sẽ chạy **Chế độ Demo Checkout** |
| `VNPAY_HASH_SECRET` | Không | Chuỗi bí mật HMAC-SHA512 của VNPay Sandbox |
| `VNPAY_URL` | Không | Mặc định `https://sandbox.vnpayment.vn/paymentv2/vpcpay.html` |
| `VNPAY_RETURN_URL` | Không | Mặc định `${NEXT_PUBLIC_APP_URL}/api/payment/vnpay-return` |
| `QUOTE_PUBLIC_KEY_ID` | Không | Định danh cặp khóa RSA (mặc định `techforge-rsa-v1`) |
| `QUOTE_RSA_PRIVATE_KEY` | Không (Prod) | Private Key PEM (escape `\n`); ở dev tự sinh & lưu `.techforge-dev-rsa.json` |
| `QUOTE_RSA_PUBLIC_KEY` | Không (Prod) | Public Key PEM tương ứng |
| `GEMINI_API_KEY` | Không | API key Google Gemini cho `/api/ai-advisor`; nếu bỏ trống chạy Demo/Local |
| `RESEND_API_KEY` | Không | API key Resend; nếu bỏ trống trả về Email HTML Preview trên UI |
| `RESEND_FROM_EMAIL` | Không | Địa chỉ gửi email (VD: `TechForge PC <noreply@techforge.vn>`) |

### Bước 3: Đồng bộ Database MySQL, Seed dữ liệu mẫu & Kiểm thử
```bash
# Cách A (khuyên dùng khi mở bằng MySQL Workbench / phpMyAdmin / DBeaver):
# Import file database/techforge_pc.sql để tạo ngay CSDL techforge_pc + toàn bộ dữ liệu mẫu để truy vấn

# Hoặc Cách B (dùng Prisma CLI khi database trống `techforge_pc` đã tạo trong MySQL):
npx prisma db push
npx prisma generate

# Nạp dữ liệu mẫu gọn nhẹ (10 users, 64 sản phẩm, 30 đơn hàng, ~170 EventLog & 20 SecurityLog)
npx tsx prisma/seed/seed.ts

# Chạy bộ kiểm thử tự động & in bảng thống kê Chương 7
npm run verify

# Khởi chạy dev server
npm run dev
```

---

## 3. Tài khoản Demo (Mật khẩu chung: `123456`)

| Vai trò | Email | Quyền hạn chính |
|---|---|---|
| `ADMIN` | `admin@techforge.vn` | Toàn quyền + truy cập `/admin/dashboard` & `/api/analytics/*` |
| `STAFF` | `staff@techforge.vn` | Quản lý sản phẩm/đơn hàng (`/admin/products`, `/admin/orders`) |
| `CUSTOMER` | `customer@techforge.vn` | Mua hàng, Build PC, xuất báo giá PDF, chia sẻ cấu hình |

---

## 4. Kịch bản Demo Đầu–Cuối (End-to-End Flow)

1. **UTM Tracking & Remarketing:**
   - Truy cập `http://localhost:3000/?utm_source=user_share&utm_medium=social&utm_campaign=build_share`.
   - `RouteTracker` tự động lưu UTM xuyên phiên và bắn sự kiện `page_view` về `EventLog`.
2. **Build PC Studio (`/build-pc`):**
   - Chọn thử CPU `LGA1700` với Mainboard `AM5` để kiểm chứng `checkPcCompatibility` báo lỗi đỏ `SOCKET_MISMATCH` tức thì.
   - Bật lọc *"Chỉ hiện tương thích"*, lắp hoàn chỉnh 8 slot và quan sát thanh tiến trình công suất PSU (`≥ 1.25× TDP`) & badge phân khúc (`GAMING`/`WORKSTATION`/`OFFICE`).
   - Nhấn **"Chia sẻ cấu hình"** để tạo link `/build-pc/[shareCode]?utm_source=user_share...`, kiểm tra nút **Clone** & **Mua cả bộ**.
3. **AI Advisor:**
   - Mở nút nổi **"AI Tư vấn PC"**, nhập: *"Tầm 22 triệu làm đồ họa và chơi Valorant, ưu tiên nguồn dư tải"*.
   - Hệ thống trả về lý do phân tích + 8 linh kiện thật trong MySQL đã qua `checkPcCompatibility`, bấm **"Áp dụng cấu hình này"**.
4. **Xuất Báo giá PDF Ký số & Xác thực QR (`/verify-quote`):**
   - Bấm **"Xuất PDF ký số"** trong Studio → tải file `TechForge-BaoGia-TFQ-....pdf` (hiển thị chuẩn Tiếng Việt bằng font `Roboto`).
   - Mở link `/verify-quote?code=TFQ-...` (hoặc quét QR trên PDF) để xác minh chữ ký số **RSA-2048 & SHA-256** trên server.
5. **Checkout Leaflet + VNPay Sandbox + Trả góp + Email (`/cart` → `/checkout`):**
   - Vào `/cart` kiểm tra voucher Remarketing theo phân khúc và xem preview `RemarketingEmail`.
   - Sang `/checkout`: chọn điểm giao hàng trên bản đồ **Leaflet/OSM** để tính khoảng cách **Haversine** & phí ship; thử bảng tính **Trả góp 3/6/9/12 tháng**; đặt hàng qua **VNPay Sandbox** (hoặc **Chế độ Demo Checkout**), và bấm **"Gửi / Xem Email Xác nhận"**.
6. **Admin BI Dashboard (`/admin/dashboard`):**
   - Đăng nhập bằng `admin@techforge.vn`, bấm nút **Admin Dashboard** trên Navbar.
   - Kiểm tra 4 KPI Cards và 5 biểu đồ **Apache ECharts**: Mạng lưới Market Basket, Biên lợi nhuận danh mục (`Bar + Line`), Phễu chuyển đổi, Chuỗi thời gian theo UTM, và Giám sát An toàn Vận hành.
   - Thử **Cross-filtering** (click cột danh mục hoặc kênh UTM) và **Drill-down** nút chi tiết SKU.
7. **Security Ops & Kiểm chứng Phòng thủ:**
   - Đăng xuất hoặc dùng `customer@techforge.vn` truy cập `/admin/dashboard` hoặc `/api/analytics` → bị chặn `403` và ghi `UNAUTHORIZED_RBAC_ACCESS` vào `SecurityLog`.
   - Thử đăng nhập sai 6 lần liên tiếp → bị Rate Limit (`429`) trong 5 phút và ghi `RATE_LIMIT_EXCEEDED`.
   - Ở trang thanh toán Demo VNPay, bấm **"Giả lập sai Checksum (Test SecurityLog)"** → hệ thống từ chối cập nhật đơn hàng và ghi `INVALID_PAYMENT_CHECKSUM` (`CRITICAL`) vào bảng giám sát trên Admin Dashboard.

---

## 5. Hướng dẫn Deploy lên Vercel & Managed MySQL

1. **Chuẩn bị Database MySQL (Aiven / TiDB Cloud / Railway / PlanetScale hoặc VPS MySQL 8.0):**
   - Tạo database `techforge_pc` và lấy URI `mysql://...` gán vào `DATABASE_URL`.
   - Import trực tiếp file `database/techforge_pc.sql` hoặc chạy từ máy local một lần:
     ```bash
     npx prisma db push
     npx tsx prisma/seed/seed.ts
     ```
2. **Sinh cặp khóa RSA cố định cho môi trường Production:**
   ```bash
   node -e "const c=require('crypto');const{publicKey,privateKey}=c.generateKeyPairSync('rsa',{modulusLength:2048,publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}});console.log('QUOTE_RSA_PRIVATE_KEY=\"'+privateKey.replace(/\n/g,'\\n')+'\"');console.log('QUOTE_RSA_PUBLIC_KEY=\"'+publicKey.replace(/\n/g,'\\n')+'\"');"
   ```
3. **Cấu hình Project trên Vercel:**
   - Import repository `Nhom08_Website-TMDT-Linh-Kien-PC-TechForge` từ GitHub vào Vercel.
   - **Build Command:** `npx prisma generate && npm run build`
   - Khai báo đầy đủ các biến môi trường trong **Project Settings → Environment Variables** (`DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, `JWT_SECRET`, `QUOTE_RSA_PRIVATE_KEY`, `QUOTE_RSA_PUBLIC_KEY`, và tùy chọn `UPSTASH_*`, `VNPAY_*`, `GEMINI_API_KEY`, `RESEND_API_KEY`).
   - Deploy và kiểm tra endpoint `/api/health`.
