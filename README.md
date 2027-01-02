# TechForge PC — Website TMĐT Linh kiện PC & Build PC Tự động

Đồ án cuối kỳ môn Thương mại Điện tử (**ECOM430984**) — Hệ thống Full-stack **Next.js 16 (App Router, TypeScript)** kết nối **MySQL 8.0 InnoDB + Prisma ORM 7 (`@prisma/adapter-mariadb`)** tích hợp công cụ **Build PC tự động**, **Báo giá / Hóa đơn PDF ký số QR (`SHA-256` + `HMAC-SHA256`)**, **Checkout bản đồ Leaflet/OpenStreetMap + VNPay Sandbox / Trả góp / COD**, **Tiếp thị số UTM / Voucher / Flash Sale / Email Cron**, và **Admin BI Dashboard (Apache ECharts + Leaflet Geo-map)**.

> **Nhánh phát triển hoàn chỉnh:** `AnhDuy` (tách từ `develop`).

---

## Tài liệu Kiến trúc & Báo cáo

- [docs/ARCHITECTURE_STEP1.md](docs/ARCHITECTURE_STEP1.md) — Sơ đồ ERD (17 nhóm / 19 bảng InnoDB) và Ma trận phân quyền 3 Role + Anonymous.
- [docs/TECHNICAL_REPORT_NOTES.md](docs/TECHNICAL_REPORT_NOTES.md) — Bảng mô hình B2C & chuỗi giá trị, 3 sơ đồ Mermaid (ERD, Flowchart thuật toán Build PC, Sequence Diagram VNPay/PDF) và kịch bản Demo đầu–cuối.

---

## Tài khoản Đăng nhập Demo (có sẵn nút điền nhanh tại `/login`)

| Email | Mật khẩu | Vai trò | Phạm vi quyền hạn |
| :--- | :---: | :---: | :--- |
| `admin@pcstore.vn` | `123456` | **ADMIN** | Toàn quyền: BI Dashboard (`/admin/dashboard`), User/Role, UTM/Voucher/Email Cron, Data Summary 19 bảng, Vận hành & Storefront |
| `staff@pcstore.vn` | `123456` | **STAFF** | Vận hành kho & đơn hàng (`/admin/operations`), thêm/sửa linh kiện chuẩn `specs`, duyệt đơn, tra cứu PDF (ẩn BI/Lợi nhuận, chặn `403`) |
| `customer@pcstore.vn` | `123456` | **CUSTOMER** | Mua sắm, Build PC, Giỏ hàng, Checkout Leaflet Map + VNPay Sandbox/Trả góp/COD, `/account` (5 tab kèm Đổi/Trả RMA), Đánh giá Verified Purchase |

---

## Cách cài đặt & Chạy nhanh (Chỉ cần 1–2 lệnh nếu đã seed DB)

### Nếu chạy trực tiếp trên máy hiện tại (đã migrate & seed sẵn MySQL 8.0)
```powershell
npm.cmd run dev
```
Sau đó mở **http://localhost:3000** (nếu đã dừng server cũ).

### Nếu cài đặt mới trên máy khác
1. **Cài thư viện:**
   ```powershell
   npm.cmd install
   ```
2. **Tạo file `.env`** từ `.env.example` (lưu ý mã hóa ký tự `@` thành `%40` trong mật khẩu `DATABASE_URL`):
   ```powershell
   Copy-Item .env.example .env
   # Cập nhật DATABASE_URL="mysql://root:<mat-khau>@localhost:3306/techforge_pc"
   ```
3. **Đồng bộ 19 bảng MySQL & Seed dữ liệu mẫu:**
   - Cách 1 (Prisma CLI):
     ```powershell
     npx.cmd prisma migrate dev
     npm.cmd run db:generate
     npm.cmd run db:seed
     ```
   - Cách 2 (MySQL Workbench): mở và chạy [database/database.sql](database/database.sql) để tạo 20 bảng InnoDB (tên bảng và chú thích tiếng Việt; dùng **Database → Reverse Engineer** xem sơ đồ EER Diagram), sau đó chạy `npm.cmd run db:seed`.
4. **Chạy ứng dụng:**
   ```powershell
   npm.cmd run dev
   ```

---

## Kiểm tra chất lượng & Đóng gói Production

```powershell
npm.cmd run typecheck   # TypeScript strict check
npm.cmd run lint        # ESLint Next.js / React 19
npm.cmd run build       # Production build (56 routes)
npm.cmd run start       # Chạy bản production tại http://localhost:3000
```

---

## Các route & tính năng chính (56 routes)

- **Cửa hàng & SEO:** `/` (Bento Grid + Flash Sale Countdown), `/products` (Bộ lọc đa tiêu chí theo JSON `specs`), `/products/[slug]` (JSON-LD `Product` / `AggregateRating` / `BreadcrumbList` + Verified Purchase Review), `/campaign/[slug]` (UTM Landing Page), `/sitemap.xml`, `/robots.txt`.
- **Build PC & Chứng từ số:** `/build-pc` (8 linh kiện lõi check 4 quy tắc + 3 ngoại vi, Thanh đo PSU đa màu, 4 Preset 1-Click, Slide-over Drawer lọc tương thích), `/build-pc?share=<code>`, `/verify-document?code=<code>` (xác thực `SHA-256` & `HMAC-SHA256`).
- **Thương mại & Khách hàng:** `/cart`, `/checkout` (Leaflet/OpenStreetMap + VNPay Sandbox + Trả góp 3–12 tháng + COD), `/account` (5 tab kèm Đổi/Trả RMA).
- **Nội bộ & Phân tích:** `/admin/operations` (`STAFF` & `ADMIN`), `/admin/dashboard` (`ADMIN` only — 4 KPI, ECharts Time-series / Funnel / Network Top 20 mua kèm / Biên lợi nhuận cross-filter, Leaflet Vietnam Geo-map, Security Ops, User/Role, UTM Builder / Voucher / Abandoned Cart Cron, Data Summary 19 bảng).
