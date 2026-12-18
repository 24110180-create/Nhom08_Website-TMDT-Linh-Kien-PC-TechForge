# Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge — Project Context & Architecture Guide

## 1. Tổng quan đề tài
**Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge** (**TechForge PC**, Đề tài A-3) — *Website TMĐT Linh kiện PC & Thiết bị công nghệ tích hợp công cụ Build PC tự động*.
Hệ thống cung cấp cửa hàng linh kiện PC, công cụ lắp ráp cấu hình tự động kiểm tra tương thích phần cứng thời gian thực, tư vấn cấu hình AI (Gemini API), xuất báo giá PDF Tiếng Việt ký số RSA/SHA-256 kèm mã QR xác thực, thanh toán VNPay Sandbox, bản đồ chi nhánh/giao hàng Leaflet/OSM, email thông báo Resend, và bảng điều khiển phân tích kinh doanh Apache ECharts.

---

## 2. Tech Stack

| Lớp kiến trúc | Công nghệ sử dụng | Ghi chú triển khai |
|---|---|---|
| **Full-stack Framework** | **Next.js (App Router)** + TypeScript | Route Groups `(store)` & `admin`, Route Handlers dưới `src/app/api/*` |
| **UI & Motion** | **Tailwind CSS v4**, **shadcn/ui**, **Framer Motion**, `lucide-react` | Component chuẩn hóa trong `src/components/ui/*`, toast qua `sonner` |
| **Validation** | **Zod** (`zod`) | Xác thực payload API & form đầu vào |
| **Database & ORM** | **MySQL 8.0** + **Prisma ORM** (`@prisma/client`, `@prisma/adapter-mariadb`, `mariadb`) | 12 bảng chuẩn hóa, Prisma Client sinh tại `src/generated/prisma`, kèm dump SQL tại `database/techforge_pc.sql` |
| **Auth & Rate Limit** | **`bcryptjs`**, **`jsonwebtoken`**, **Upstash Redis (`@upstash/redis`, `@upstash/ratelimit`)** | RBAC 3 vai trò (`CUSTOMER`, `STAFF`, `ADMIN`); fallback in-memory khi chưa cấu hình Redis |
| **AI Advisor** | **Gemini API** | Tư vấn cấu hình PC theo ngân sách & nhu cầu tại `/api/ai-advisor` |
| **Payment** | **VNPay Sandbox** | Tạo URL thanh toán, kiểm tra chữ ký HMAC-SHA512 (`checksumValid`) & IPN |
| **PDF, Font & QR** | **`pdf-lib`**, **`@pdf-lib/fontkit`**, **`qrcode`**, `node:crypto` | Xuất báo giá PDF hỗ trợ font Tiếng Việt (`public/fonts/`), băm `SHA-256`, ký số `RSA` & QR `/verify-quote` |
| **Charts & Map** | **Apache ECharts (`echarts`)**, **Leaflet / OpenStreetMap (`leaflet`, `react-leaflet`)** | BI Dashboard doanh thu/lợi nhuận/phễu & bản đồ cửa hàng/giao nhận |
| **Email** | **Resend (`resend`)**, **React Email (`@react-email/components`)** | Gửi email xác nhận đơn hàng & báo giá tại `/api/email` |

---

## 3. Phân chia cấu trúc thư mục theo 3 vai trò (SV1 / SV2 / SV3)

```text
src/
├── app/
│   ├── (store)/                     # [SV1 + SV2] Storefront & Công cụ Build PC
│   │   ├── products/                # [SV1] Danh sách & bộ lọc sản phẩm
│   │   ├── products/[slug]/         # [SV1] Chi tiết sản phẩm & thông số kỹ thuật
│   │   ├── cart/                    # [SV1] Giỏ hàng
│   │   ├── checkout/                # [SV1/SV2] Đặt hàng, trả góp & VNPay Sandbox
│   │   ├── build-pc/                # [SV2] Công cụ Build PC tự động & kiểm tra tương thích
│   │   ├── build-pc/[shareCode]/    # [SV2] Xem & nạp cấu hình chia sẻ qua shareCode
│   │   └── verify-quote/            # [SV2] Tra cứu & xác thực chữ ký số báo giá PDF
│   ├── admin/                       # [SV3] Khu vực quản trị (RBAC: STAFF / ADMIN)
│   │   ├── dashboard/               # [SV3] Dashboard Apache ECharts, KPI & Event funnel
│   │   ├── products/                # [SV3] Quản lý sản phẩm, tồn kho & giá vốn
│   │   └── orders/                  # [SV3] Quản lý đơn hàng & trạng thái thanh toán
│   └── api/
│       ├── auth/                    # [SV1] Đăng ký, đăng nhập, hồ sơ phiên JWT
│       ├── products/                # [SV1/SV3] Truy vấn & CRUD sản phẩm + ProductSpec
│       ├── build-pc/                # [SV2] Kiểm tra tương thích, lưu/chia sẻ Build & xuất PDF
│       ├── ai-advisor/              # [SV2] Tư vấn cấu hình PC bằng Gemini API
│       ├── orders/                  # [SV1/SV3] Tạo & cập nhật đơn hàng
│       ├── payment/                 # [SV2] Thanh toán VNPay Sandbox & xác thực checksum
│       ├── events/                  # [SV3] Thu thập EventLog cho phễu chuyển đổi
│       ├── analytics/               # [SV3] Tổng hợp dữ liệu biểu đồ ECharts
│       ├── email/                   # [SV1/SV2] Gửi email Resend + React Email
│       └── health/                  # Healthcheck hệ thống
├── components/
│   ├── ui/                          # shadcn/ui base components
│   ├── layout/                      # [SV1] Header, Footer, Navbar, Admin Sidebar
│   ├── store/                       # [SV1] ProductCard, Filters, CartDrawer
│   ├── build-pc/                    # [SV2] ComponentSelector, CompatibilityBanner, PsuMeter
│   ├── map/                         # [SV1] Bản đồ Leaflet/OSM cửa hàng & giao hàng
│   ├── dashboard/                   # [SV3] ECharts wrappers, KPI cards, Funnel charts
│   └── emails/                      # [SV1/SV2] Templates React Email
├── generated/prisma/                # Prisma Client sinh tự động
└── lib/
    ├── prisma.ts                    # Singleton PrismaClient + PrismaPg
    ├── compatibility.ts             # Thuật toán checkPcCompatibility & phân loại targetSegment
    ├── api-response.ts              # Chuẩn hóa phản hồi JSON API
    ├── auth.ts                      # Bcrypt, JWT & RBAC guards
    ├── rate-limit.ts                # Upstash Redis rate limiter (fallback in-memory)
    ├── security-log.ts              # Ghi nhận SecurityLog
    ├── vnpay.ts                     # VNPay Sandbox URL & HMAC-SHA512 verifier
    ├── quotation-crypto.ts          # SHA-256 hash, RSA signature & QR generator
    ├── format.ts                    # Định dạng VND & sinh mã TF*
    └── utils.ts                     # cn() helper (shadcn/ui)
database/
├── schema.sql                       # DDL tạo 12 bảng MySQL 8.0
└── techforge_pc.sql                 # Dump MySQL đầy đủ cấu trúc + dữ liệu mẫu (import trực tiếp để truy vấn)
prisma/
├── schema.prisma                    # 12 bảng MySQL chuẩn hóa
└── seed/seed.ts                     # Dữ liệu mẫu users, categories, products, specs, orders, events & security logs
public/
├── fonts/                           # Font Unicode Tiếng Việt cho @pdf-lib/fontkit
└── images/products/                 # Ảnh linh kiện PC
```

---

## 4. Phân quyền RBAC
- **`CUSTOMER`**: Duyệt sản phẩm, Build PC, lưu/chia sẻ cấu hình, tạo báo giá PDF, đặt hàng, thanh toán VNPay, xem đơn hàng cá nhân.
- **`STAFF`**: Quyền `CUSTOMER` + quản lý sản phẩm, cập nhật tồn kho, xử lý đơn hàng, tra cứu báo giá.
- **`ADMIN`**: Toàn quyền hệ thống, xem Dashboard doanh thu/lợi nhuận gộp (`salePrice - costPrice`), `SecurityLog`, `EventLog`, phân quyền tài khoản.

---

## 5. Quy ước API JSON

Mọi API Route trong `src/app/api/**` trả về JSON thống nhất theo định dạng:

```ts
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  details?: unknown;
}
```

### Ví dụ phản hồi thành công (`200` / `201`)
```json
{
  "success": true,
  "data": {
    "compatible": true,
    "targetSegment": "GAMING",
    "recommendedPsuWatt": 688
  }
}
```

### Ví dụ phản hồi lỗi (`400` / `401` / `403` / `404` / `409` / `429` / `500`)
```json
{
  "success": false,
  "error": "Socket CPU (LGA1700) không tương thích với Mainboard (AM5).",
  "code": "VALIDATION_ERROR"
}
```

---

## 6. Quy tắc tương thích Build PC (`src/lib/compatibility.ts`)
- `CPU.socket === MAINBOARD.socket`
- `RAM.ramType === MAINBOARD.ramType`, tổng số thanh RAM $\le$ `MAINBOARD.ramSlots`, tổng dung lượng RAM $\le$ `MAINBOARD.maxRamGb`
- `PSU.psuWattage >= 1.25 * (CPU.tdpWatt + VGA.tdpWatt + 100)`
- `VGA.vgaLengthMm <= CASE.caseMaxVgaMm`
- Tự động phân loại `targetSegment`: `GAMING` / `WORKSTATION` / `OFFICE`.
