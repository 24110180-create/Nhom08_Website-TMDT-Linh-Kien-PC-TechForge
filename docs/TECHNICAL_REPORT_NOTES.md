# Ghi chú Kỹ thuật & Tài liệu Đưa vào Báo cáo Cuối kỳ (ECOM430984)

> Tài liệu tổng hợp cho đề tài: **Website TMĐT Linh kiện PC & Thiết bị công nghệ tích hợp công cụ Build PC tự động — TechForge PC** (nhánh `AnhDuy`).

---

## (a) Mô hình Kinh doanh B2C & Chuỗi giá trị Đề tài Build PC

| Thành phần | Mô tả áp dụng trong TechForge PC |
| :--- | :--- |
| **Mô hình TMĐT** | **B2C (Business-to-Consumer) Smart Retail** chuyên biệt linh kiện PC & ngoại vi (không showroom rườm rà, tập trung trải nghiệm số hóa Build PC). |
| **Nguồn doanh thu** | Bán lẻ 8 linh kiện cốt lõi (`CPU`, `MAINBOARD`, `RAM`, `VGA`, `SSD`, `PSU`, `CASE`, `COOLER`) + bán chéo (cross-sell) 3 thiết bị ngoại vi (`MONITOR`, `KEYBOARD`, `MOUSE`). Biên lợi nhuận gộp tính trực tiếp từ `(unit_price - cost_price_snapshot) * quantity`. |
| **Chuỗi giá trị — Thu hút (Acquisition)** | Technical SEO (`sitemap.xml`, `robots.txt`, JSON-LD `Product` / `AggregateRating` / `BreadcrumbList`), Landing Page chiến dịch UTM (`/campaign/[slug]`), link chia sẻ cấu hình PC (`/build-pc?share=<code>` — User-generated traffic). |
| **Chuỗi giá trị — Tư vấn & Cấu hình (Consideration)** | Công cụ **Build PC tự động** kiểm tra 4 quy tắc tương thích thời gian thực, 1-Click Preset Builds (*Văn phòng ~13tr*, *Gaming 1080p ~22tr*, *Đồ họa 2K ~40tr*, *Hi-End 4K ~77tr*), xuất báo giá PDF ký số QR không cần đăng nhập. |
| **Chuỗi giá trị — Chuyển đổi & Thanh toán (Conversion)** | Giỏ hàng DB + Voucher transaction-safe + Flash Sale Countdown + Bản đồ **Leaflet/OpenStreetMap** tính phí vận chuyển theo km (Haversine) + 3 phương thức thanh toán (**VNPay Sandbox HMAC-SHA512**, **Trả góp 3–12 tháng**, **COD**). |
| **Chuỗi giá trị — Giữ chân & Phân tích (Retention & BI)** | Email xác nhận đơn hàng & **Abandoned Cart Remarketing**, Verified Purchase Review (chỉ đơn `COMPLETED`), **Admin BI Dashboard** (Network co-purchase, Biên lợi nhuận, Phễu UTM, Geo-map, Security Ops). |

---

## (b) Sơ đồ Kỹ thuật (Mermaid)

### 1. Sơ đồ CSDL (ERD — 17 Nhóm / 19 Bảng InnoDB MySQL 8.0)

```mermaid
erDiagram
    users ||--o{ pc_builds : creates
    users ||--o| carts : owns
    users ||--o{ orders : places
    users ||--o{ digital_documents : owns
    users ||--o{ reviews : writes
    users ||--o{ email_logs : receives
    users ||--o{ event_logs : triggers
    users ||--o{ audit_logs : audited
    categories ||--o{ products : classifies
    categories ||--o{ vouchers : scopes
    products ||--o{ pc_build_items : selected_in
    products ||--o{ cart_items : added_to
    products ||--o{ order_items : sold_in
    products ||--o{ reviews : reviewed
    products ||--o{ flash_sale_items : discounted_in
    products ||--o{ event_logs : tracked
    pc_builds ||--o{ pc_build_items : contains
    pc_builds ||--o{ orders : converted_to
    carts ||--o{ cart_items : contains
    vouchers ||--o{ orders : applied_to
    orders ||--o{ order_items : contains
    orders ||--o{ payments : paid_by
    orders ||--o{ reviews : verifies
    flash_sales ||--o{ flash_sale_items : schedules
```

### 2. Flowchart Thuật toán Kiểm tra Tương thích Build PC (4 Quy tắc + PSU Meter)

```mermaid
flowchart TD
    A["Người dùng chọn linh kiện trong Slide-over Drawer"] --> B{"Thuộc nhóm 8 CORE_PC?"}
    B -- Không (Ngoại vi) --> Z["Chỉ cộng tiền báo giá"]
    B -- Có --> C["Luật 1: CPU.socket == MAINBOARD.socket?"]
    C -- Sai --> E1["Gắn lỗi SOCKET (đỏ)"]
    C -- Đúng --> D["Luật 2: RAM.ramType == MAINBOARD.ramType và tổng thanh <= ramSlots?"]
    D -- Sai --> E2["Gắn lỗi RAM (đỏ)"]
    D -- Đúng --> F["Luật 3: MAINBOARD.formFactor thuộc CASE.supportedFormFactors?"]
    F -- Sai --> E3["Gắn lỗi FORM_FACTOR (đỏ)"]
    F -- Đúng --> G["Luật 4: req = (CPU.tdp + VGA.tdp + 100) * 1.25 <= PSU.wattage?"]
    G -- Sai --> E4["Gắn lỗi PSU thiếu tải (đỏ >90%)"]
    G -- Đúng --> H["Tính % tải PSU: Xanh <70% | Vàng 70-90% | Đỏ >90%"]
    E1 --> I["Cập nhật Sticky Summary + Cảnh báo slot"]
    E2 --> I
    E3 --> I
    E4 --> I
    H --> I
    Z --> I
    I --> J["Phân khúc OFFICE (<15tr) / GAMING (15-30tr) / WORKSTATION (>30tr)"]
```

### 3. Sequence Diagram — VNPay Sandbox `HMAC-SHA512` & Chữ ký số PDF (`SHA-256` / `HMAC-SHA256`)

```mermaid
sequenceDiagram
    actor U as Khách hàng (Customer)
    participant FE as Next.js Frontend
    participant API as Route Handler API
    participant DB as MySQL 8.0 (InnoDB)
    participant VNP as VNPay Sandbox / Simulator

    U->>FE: Đặt hàng (Leaflet Map + Voucher + VNPay)
    FE->>API: POST /api/orders
    API->>DB: $transaction(): trừ kho, trừ voucher, lưu orders/payments, ghi event purchase
    DB-->>API: orderCode + txnRef
    API-->>FE: Tạo đơn thành công
    FE->>API: POST /api/payments/vnpay/create
    API->>API: Ký HMAC-SHA512 (VNP_HASH_SECRET)
    API-->>FE: paymentUrl + simulator URLs
    U->>VNP: Thanh toán (hoặc Sandbox Simulator)
    VNP-->>API: GET /api/payments/vnpay/return & /ipn
    API->>API: Verify HMAC-SHA512 (sai -> ghi audit_logs VNPAY_INVALID_CHECKSUM)
    API->>DB: Cập nhật payment_status=PAID & order.status=CONFIRMED
    U->>FE: Tải Hóa đơn PDF có QR
    FE->>API: POST /api/documents/generate
    API->>API: SHA-256(canonical JSON) + HMAC-SHA256(DOC_SIGN_SECRET)
    API->>DB: Lưu digital_documents
    API-->>U: File PDF A4 nhúng QR /verify-document?code=INV-...
```

---

## (c) Kịch bản Demo Đầu–Cuối (End-to-End Demo Script cho Buổi Bảo vệ)

1. **Bắt nguồn UTM Marketing:** Mở `/campaign/back-to-school-gaming-2026?utm_source=tiktok&utm_medium=short_video&utm_campaign=build_pc_viral` → Cookie `tf_utm_*` tự động lưu và ghi `page_view` vào bảng `event_logs`.
2. **Duyệt danh mục & SEO:** Mở `/products?category=CPU&socket=AM5` và `/products/<slug>` → Kiểm tra JSON-LD (`Product`, `AggregateRating`, `BreadcrumbList`) và hệ thống Verified Purchase Review.
3. **Build PC Tự động:** Vào `/build-pc`, thử chọn CPU Intel `LGA1700` + Mainboard `AM5` để trình diễn cảnh báo đỏ **xung đột Socket** → Bấm preset **Gaming 1080p Quốc dân** → Kiểm tra **Thanh đo PSU xanh** → Bấm **Chia sẻ link** & **Xuất PDF QR** (tải PDF có dấu tiếng Việt sắc nét).
4. **Xác thực chứng từ PDF:** Quét QR trên PDF (hoặc mở `/verify-document?code=<docCode>`) → Hiện banner xanh **VERIFIED** đối chiếu khớp `SHA-256` & `HMAC-SHA256`. (Demo bổ sung: sửa 1 số trong `payload_json` trên MySQL Workbench rồi kiểm tra lại → hiện cảnh báo đỏ **TAMPERED**).
5. **Giỏ hàng, Bản đồ & Thanh toán:** Bấm **Thêm cấu hình vào Giỏ** → Đăng nhập bằng nút **`Demo Customer`** (`customer@pcstore.vn` / `123456`) → Vào `/checkout`, kéo ghim **Leaflet Map** sang Đà Nẵng/Hà Nội xem khoảng cách `km` và phí ship nhảy trực tiếp → Chọn **VNPay Sandbox** → Bấm **Mô phỏng Thanh toán THÀNH CÔNG** → Tải Hóa đơn PDF QR trong `/account`.
6. **Phân quyền Staff vs Admin:**
   - Đăng nhập **`Demo Staff`** (`staff@pcstore.vn` / `123456`) → Vào `/admin/operations` (thấy kho, đơn, tra cứu PDF; menu BI/Lợi nhuận bị ẩn và API `/api/admin/bi/overview` trả **`403`**).
   - Đăng nhập **`Demo Admin`** (`admin@pcstore.vn` / `123456`) → Vào `/admin/dashboard`:
     - Xem 4 KPI, biểu đồ **Network mua kèm**, **Biên lợi nhuận** (bấm cột cross-filter), **Phễu chuyển đổi UTM**, **Bản đồ Việt Nam Leaflet**, và **Giám sát An toàn Vận hành** (hiển thị sẵn TK `khach12@pcstore.vn` bị khóa, `VNPAY_INVALID_CHECKSUM`, IP click ảo `203.0.113.45` `35/phút`).
     - Chuyển tab **UTM / Voucher / Email Cron** → Bấm **"Chạy quét Abandoned Cart ngay"** để gửi email nhắc giỏ bỏ quên.
     - Chuyển tab **Data Summary (19 bảng)** để đối chiếu số liệu báo cáo.
