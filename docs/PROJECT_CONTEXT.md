# TechForge PC — Project Context & Architecture Guide

## 1. Tổng quan đề tài
**TechForge PC** là hệ thống Website Thương mại Điện tử chuyên kinh doanh Linh kiện PC & Thiết bị công nghệ, tích hợp công cụ **Build PC tự động** (kiểm tra tương thích phần cứng thời gian thực, ước tính công suất nguồn, phân khúc cấu hình), **xuất báo giá PDF ký số (RSA/SHA-256 + QR Code)**, **thanh toán VNPay Sandbox**, và **Admin Analytics Dashboard** (Apache ECharts + phễu chuyển đổi sự kiện).

---

## 2. Tech Stack

| Lớp kiến trúc | Công nghệ sử dụng | Ghi chú triển khai |
|---|---|---|
| **Full-stack Framework** | **Next.js (App Router)** + TypeScript | Route Groups `(store)` & `admin`, API Route Handlers dưới `src/app/api/*` |
| **Styling & UI** | **Tailwind CSS** + `lucide-react` | Responsive Storefront, PC Builder & Admin Dashboard |
| **Database** | **MySQL 8.0** | Lưu trữ quan hệ chuẩn hóa 12 bảng + `specJson` (`Json`) |
| **ORM** | **Prisma ORM** (`prisma`, `@prisma/client`, `@prisma/adapter-mariadb`, `mariadb`) | Singleton `PrismaClient` (`PrismaMariaDb`) tại `src/lib/prisma.ts`, Client sinh tại `src/generated/prisma` |
| **Charts & BI** | **Apache ECharts** (`echarts`) | Doanh thu, lợi nhuận gộp (`salePrice - costPrice`), funnel EventLog, phân khúc Build PC |
| **Payment** | **VNPay Sandbox** | Tạo URL thanh toán, xác minh chữ ký `vnp_SecureHash` (`checksumValid`) & IPN callback |
| **PDF & Ký số** | **`pdf-lib`**, **`@pdf-lib/fontkit`**, **`qrcode`**, **`node:crypto` (RSA / SHA-256)** | Sinh file PDF báo giá hỗ trợ font Tiếng Việt (`public/fonts/`), mã QR tra cứu (`/verify-quote`), băm `SHA-256` & ký số `RSA` |
| **Auth & Security** | **`bcryptjs`**, **`jsonwebtoken`**, **`zod`**, **`@upstash/ratelimit`**, `SecurityLog` | RBAC 3 vai trò: `CUSTOMER`, `STAFF`, `ADMIN`; validate payload & ghi nhận sự kiện bảo mật |

---

## 3. Cấu trúc thư mục chính

```text
src/
├── app/
│   ├── (store)/
│   │   ├── products/        # Danh mục & chi tiết linh kiện PC
│   │   ├── build-pc/        # Công cụ Build PC & kiểm tra tương thích
│   │   ├── cart/            # Giỏ hàng & voucher Remarketing
│   │   ├── checkout/        # Thanh toán, trả góp, bản đồ & VNPay
│   │   └── verify-quote/    # Trang xác thực chữ ký số báo giá PDF
│   ├── login/               # Đăng nhập
│   ├── register/            # Đăng ký tài khoản
│   ├── admin/
│   │   ├── dashboard/       # Dashboard thống kê ECharts & giám sát an toàn
│   │   ├── products/        # Quản trị sản phẩm & tồn kho
│   │   └── orders/          # Quản trị đơn hàng
│   └── api/
│       ├── auth/            # Đăng ký, đăng nhập, phiên JWT
│       ├── products/        # CRUD & lọc sản phẩm theo thông số
│       ├── build-pc/        # Kiểm tra tương thích, lưu/chia sẻ cấu hình & xuất báo giá PDF
│       ├── ai-advisor/      # Tư vấn cấu hình PC (Gemini API / local fallback)
│       ├── orders/          # Tạo đơn hàng & quản lý trạng thái
│       ├── payment/         # Tạo link VNPay Sandbox & xử lý Return/IPN
│       ├── email/           # Gửi email xác nhận / remarketing (Resend + React Email)
│       ├── events/          # Thu thập EventLog (view, add_to_build, checkout...)
│       └── analytics/       # Dữ liệu tổng hợp cho Apache ECharts
├── components/
│   ├── ui/                  # UI primitives (shadcn/ui)
│   ├── store/               # UI cửa hàng, ProductCard, bộ lọc, banner remarketing
│   ├── build-pc/            # UI chọn linh kiện, thanh tương thích, công suất PSU
│   ├── checkout/            # UI thanh toán & tính trả góp
│   ├── map/                 # Bản đồ Leaflet/OSM tính khoảng cách & phí ship
│   ├── emails/              # Mẫu React Email
│   ├── dashboard/           # Wrapper component Apache ECharts & KPI cards
│   └── layout/              # Header, Footer, Navbar, RouteTracker
├── generated/
│   └── prisma/              # Prisma Client được generate từ prisma/schema.prisma
└── lib/
    ├── prisma.ts            # Singleton PrismaClient + PrismaMariaDb adapter
    ├── compatibility.ts     # Thuật toán checkPcCompatibility & phân loại targetSegment
    ├── api-response.ts      # Helper chuẩn hóa ApiResponse { success, data, error }
    └── contracts.ts         # Hằng số dùng chung: EVENT_NAMES, UTM_SOURCES, SECURITY_EVENT_TYPES
database/
├── schema.sql               # DDL 12 bảng MySQL 8.0 + 4 SQL Views cho MySQL Workbench
└── workbench_queries.sql    # Các câu SELECT kiểm tra nhanh trên MySQL Workbench
prisma/
├── schema.prisma            # Định nghĩa 12 bảng MySQL 8.0
└── seed/                    # Dữ liệu mẫu linh kiện, tài khoản, đơn hàng & event logs
public/
├── fonts/                   # Font Roboto Unicode Tiếng Việt cho PDF
└── images/products/         # Ảnh minh họa 8 danh mục linh kiện PC
```

---

## 4. Quy ước API Response

Mọi API Route trong `src/app/api/**` **bắt buộc** trả về JSON thống nhất theo cấu trúc chuẩn:

```ts
export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T | null;
  error: {
    code: string;
    message: string;
    details?: unknown;
  } | null;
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
  },
  "error": null
}
```

### Ví dụ phản hồi lỗi (`400` / `401` / `403` / `404` / `422` / `500`)
```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Socket CPU (LGA1700) không tương thích với Mainboard (AM5).",
    "details": {
      "field": "mainboard"
    }
  }
}
```

### Quy ước mã lỗi phổ biến
- `VALIDATION_ERROR` (`400` / `422`): Dữ liệu đầu vào hoặc cấu hình linh kiện không hợp lệ.
- `UNAUTHORIZED` (`401`): Thiếu hoặc JWT không hợp lệ.
- `FORBIDDEN` (`403`): Không đủ quyền RBAC (`CUSTOMER` / `STAFF` / `ADMIN`).
- `NOT_FOUND` (`404`): Không tìm thấy tài nguyên (sản phẩm, mã báo giá, đơn hàng).
- `CONFLICT` (`409`): Trùng email, mã SKU, `shareCode`, `verifyCode` hoặc không đủ tồn kho (`stockQty`).
- `INTERNAL_ERROR` (`500`): Lỗi hệ thống không mong muốn (không làm lộ stack trace ở production).

---

## 5. Quy tắc nghiệp vụ cốt lõi

1. **Kiểm tra tương thích Build PC (`src/lib/compatibility.ts`)**:
   - `CPU.socket === MAINBOARD.socket`
   - `RAM.ramType === MAINBOARD.ramType`, số thanh RAM $\le$ `MAINBOARD.ramSlots`, tổng dung lượng RAM $\le$ `MAINBOARD.maxRamGb`
   - `PSU.psuWattage >= 1.25 * (CPU.tdpWatt + VGA.tdpWatt + 100)`
   - `VGA.vgaLengthMm <= CASE.caseMaxVgaMm`
   - Tự động phân loại `targetSegment`: `GAMING`, `WORKSTATION`, hoặc `OFFICE`.
2. **Bảo mật & Chống giả mạo báo giá**:
   - Mỗi `Quotation` lưu `verifyCode`, `docHashSha256` (SHA-256 payload báo giá/PDF), và `digitalSignature` (chữ ký RSA).
   - Trang `/verify-quote` xác thực toàn vẹn dữ liệu dựa trên `verifyCode` và đối chiếu chữ ký số.
3. **Theo dõi chuyển đổi & Kiểm toán**:
   - `EventLog` ghi nhận hành vi người dùng ẩn danh/đăng nhập theo `sessionId`, `utmSource`, `deviceType`.
   - `SecurityLog` ghi nhận các sự kiện quan trọng (đăng nhập thất bại, sai checksum VNPay, truy cập trái phép RBAC).
