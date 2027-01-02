# Kiến trúc CSDL (18 Nhóm / 20 Bảng MySQL 8.0) & Ma trận Phân quyền 3 Role

## 1. Sơ đồ ERD tổng thể (Chuẩn Reverse Engineer MySQL Workbench)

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
    users ||--o{ return_requests : submits
    users ||--o{ return_requests : resolves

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
    orders ||--o{ return_requests : has_rma
    order_items ||--o{ return_requests : returned_item

    flash_sales ||--o{ flash_sale_items : schedules
```

### Danh mục 18 nhóm thực thể (20 bảng vật lý InnoDB `utf8mb4_unicode_ci`)

| # | Bảng MySQL | Mục đích chính | Khóa ngoại / Ràng buộc nổi bật |
| :-: | :--- | :--- | :--- |
| 1 | `users` | Tài khoản `CUSTOMER` / `STAFF` / `ADMIN` + chống brute-force (`failed_login_attempts`, `locked_until`) | `email` UNIQUE |
| 2 | `categories` | 11 danh mục (`8 CORE_PC` + `3 PERIPHERAL`) | `slug`, `code` UNIQUE |
| 3 | `products` | Sản phẩm linh kiện, `cost_price`, `price`, `original_price`, JSON `specs` chuẩn hóa | `category_id` FK, `sku`/`slug` UNIQUE |
| 4 | `pc_builds` | Cấu hình Build PC, `segment`, `total_tdp`, `is_compatible`, UTM | `user_id` FK nullable, `share_code` UNIQUE |
| 5 | `pc_build_items` | Chi tiết từng slot linh kiện trong cấu hình | `(pc_build_id, product_id)` UNIQUE |
| 6 | `carts`, `cart_items` | Giỏ hàng lưu DB phục vụ Abandoned Cart Remarketing | `carts.user_id` UNIQUE FK |
| 7 | `orders` | Đơn hàng, tọa độ giao hàng (`lat`, `lng`, `distance_km`, `province`), UTM | `user_id`, `voucher_id`, `pc_build_id` FK |
| 8 | `order_items` | Dòng hàng kèm `unit_price` & `cost_price_snapshot` (tính lợi nhuận lịch sử) | `order_id`, `product_id` FK |
| 9 | `payments` | VNPay (`vnp_secure_hash`), VietQR động, Trả góp 3–12 tháng, COD | `order_id` FK, `transaction_ref` UNIQUE |
| 10 | `digital_documents` | Chứng từ PDF (`BUILD_QUOTE`, `ORDER_INVOICE`), `SHA-256` & `HMAC-SHA256` | `doc_code` UNIQUE, `user_id` FK nullable |
| 11 | `reviews` | Đánh giá Verified Purchase (chỉ từ đơn `COMPLETED`) | `(user_id, product_id, order_id)` UNIQUE |
| 12 | `campaigns` | Landing Page chiến dịch tiếp thị UTM | `slug` UNIQUE |
| 13 | `vouchers` | Mã giảm giá `%` / tiền cố định, giới hạn lượt dùng (`used_count < usage_limit`) | `code` UNIQUE, `category_id` FK nullable |
| 14 | `flash_sales`, `flash_sale_items` | Khung giờ vàng Flash Sale kèm suất giới hạn | `(flash_sale_id, product_id)` UNIQUE |
| 15 | `email_logs` | Lịch sử gửi / mock Email xác nhận đơn & Abandoned Cart | `user_id` FK nullable |
| 16 | `event_logs` | Live Event Tracking (`page_view`..`purchase`), thiết bị, IP, UTM | `user_id`, `product_id` FK nullable |
| 17 | `audit_logs` | Nhật ký an toàn & kiểm toán (login sai, RBAC 403, checksum VNPay, sửa giá/kho) | `user_id` FK nullable |
| 18 | `return_requests` | Yêu cầu Đổi / Trả & Hoàn tiền (RMA), trạng thái kiểm định & hoàn kho tự động | `order_id`, `order_item_id`, `user_id`, `resolved_by_id` FK, `rma_code` UNIQUE |

---

## 2. Ma trận Phân quyền RBAC (3 Role trong CSDL + Anonymous)

| Tài nguyên / Hành động | Anonymous (Chưa đăng nhập) | `CUSTOMER` | `STAFF` | `ADMIN` |
| :--- | :---: | :---: | :---: | :---: |
| Xem Trang chủ, Danh mục, Chi tiết SP, Landing UTM | ✅ | ✅ | ✅ | ✅ |
| Dùng Build PC Studio, chia sẻ link & xuất PDF báo giá | ✅ | ✅ | ✅ | ✅ |
| Xác thực chứng từ PDF/QR (`/verify-document`) | ✅ | ✅ | ✅ | ✅ |
| Gửi Live Event Tracking (`POST /api/tracking/event`) | ✅ | ✅ | ✅ | ✅ |
| Lưu cấu hình vào tài khoản, Giỏ hàng, Checkout | 🔒 Yêu cầu login | ✅ | ✅ | ✅ |
| Khu vực Khách hàng (`/account`: Hồ sơ, Đơn, Build đã lưu, Voucher) | ❌ Redirect `/login` | ✅ (chỉ dữ liệu mình) | ✅ (chỉ dữ liệu mình) | ✅ |
| Gửi Đánh giá Verified Purchase (đơn `COMPLETED`) | ❌ `401` | ✅ | ❌ | ✅ |
| Gửi & theo dõi yêu cầu Đổi / Trả / Hoàn tiền (`/account`, `/api/returns`) | ❌ `401` | ✅ (chỉ đơn `COMPLETED` của mình) | ✅ | ✅ |
| Khu vực Vận hành (`/admin/operations`, `/api/admin/operations/*`) | ❌ Redirect / `401` | ❌ `403` | ✅ | ✅ |
| Quản trị SP, giá, tồn kho, duyệt đơn, xử lý RMA, tra cứu chứng từ | ❌ `401` | ❌ `403` | ✅ | ✅ |
| Executive BI Dashboard (`/admin/dashboard`, `/api/admin/bi/*`) | ❌ Redirect / `401` | ❌ `403` | ❌ `403` (ẩn menu) | ✅ |
| Quản lý User/Role, Chiến dịch UTM, Voucher, Flash Sale, Audit Logs | ❌ `401` | ❌ `403` | ❌ `403` | ✅ |
| Kích hoạt Cron quét Abandoned Cart (`POST /api/cron/abandoned-cart`) | 🔒 Cần `CRON_SECRET` | ❌ `403` | ❌ `403` | ✅ |
