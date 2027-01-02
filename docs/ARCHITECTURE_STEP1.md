# Kiến trúc CSDL (18 Nhóm / 20 Bảng MySQL 8.0) & Ma trận Phân quyền 3 Role

## 1. Sơ đồ ERD tổng thể (Chuẩn Reverse Engineer MySQL Workbench)

```mermaid
erDiagram
    nguoi_dung ||--o{ cau_hinh_pc : tao
    nguoi_dung ||--o| gio_hang : so_huu
    nguoi_dung ||--o{ don_hang : dat
    nguoi_dung ||--o{ chung_tu_so : so_huu
    nguoi_dung ||--o{ danh_gia : viet
    nguoi_dung ||--o{ nhat_ky_email : nhan
    nguoi_dung ||--o{ nhat_ky_su_kien : kich_hoat
    nguoi_dung ||--o{ nhat_ky_kiem_toan : ghi_nhan
    nguoi_dung ||--o{ yeu_cau_doi_tra : gui
    nguoi_dung ||--o{ yeu_cau_doi_tra : xu_ly

    danh_muc ||--o{ san_pham : phan_loai
    danh_muc ||--o{ ma_giam_gia : ap_dung

    san_pham ||--o{ chi_tiet_cau_hinh_pc : duoc_chon
    san_pham ||--o{ chi_tiet_gio_hang : trong_gio
    san_pham ||--o{ chi_tiet_don_hang : da_ban
    san_pham ||--o{ danh_gia : duoc_danh_gia
    san_pham ||--o{ chi_tiet_flash_sale : giam_gia
    san_pham ||--o{ nhat_ky_su_kien : theo_doi

    cau_hinh_pc ||--o{ chi_tiet_cau_hinh_pc : gom
    cau_hinh_pc ||--o{ don_hang : chuyen_doi

    gio_hang ||--o{ chi_tiet_gio_hang : gom

    ma_giam_gia ||--o{ don_hang : ap_dung
    don_hang ||--o{ chi_tiet_don_hang : gom
    don_hang ||--o{ thanh_toan : thanh_toan_boi
    don_hang ||--o{ danh_gia : xac_thuc
    don_hang ||--o{ yeu_cau_doi_tra : co_rma
    chi_tiet_don_hang ||--o{ yeu_cau_doi_tra : sp_doi_tra

    flash_sale ||--o{ chi_tiet_flash_sale : lich_ban
```

### Danh mục 18 nhóm thực thể (20 bảng vật lý InnoDB `utf8mb4_unicode_ci`)

| # | Bảng MySQL | Mục đích chính | Khóa ngoại / Ràng buộc nổi bật |
| :-: | :--- | :--- | :--- |
| 1 | `nguoi_dung` | Tài khoản `CUSTOMER` / `STAFF` / `ADMIN` + chống brute-force (`failed_login_attempts`, `locked_until`) | `email` UNIQUE |
| 2 | `danh_muc` | 11 danh mục (`8 CORE_PC` + `3 PERIPHERAL`) | `slug`, `code` UNIQUE |
| 3 | `san_pham` | Sản phẩm linh kiện, `cost_price`, `price`, `original_price`, JSON `specs` chuẩn hóa | `category_id` FK, `sku`/`slug` UNIQUE |
| 4 | `cau_hinh_pc` | Cấu hình Build PC, `segment`, `total_tdp`, `is_compatible`, UTM | `user_id` FK nullable, `share_code` UNIQUE |
| 5 | `chi_tiet_cau_hinh_pc` | Chi tiết từng slot linh kiện trong cấu hình | `(pc_build_id, product_id)` UNIQUE |
| 6 | `gio_hang`, `chi_tiet_gio_hang` | Giỏ hàng lưu DB phục vụ Abandoned Cart Remarketing | `gio_hang.user_id` UNIQUE FK |
| 7 | `don_hang` | Đơn hàng, tọa độ giao hàng (`lat`, `lng`, `distance_km`, `province`), UTM | `user_id`, `voucher_id`, `pc_build_id` FK |
| 8 | `chi_tiet_don_hang` | Dòng hàng kèm `unit_price` & `cost_price_snapshot` (tính lợi nhuận lịch sử) | `order_id`, `product_id` FK |
| 9 | `thanh_toan` | VNPay (`vnp_secure_hash`), VietQR động, Trả góp 3–12 tháng, COD | `order_id` FK, `transaction_ref` UNIQUE |
| 10 | `chung_tu_so` | Chứng từ PDF (`BUILD_QUOTE`, `ORDER_INVOICE`), `SHA-256` & `HMAC-SHA256` | `doc_code` UNIQUE, `user_id` FK nullable |
| 11 | `danh_gia` | Đánh giá Verified Purchase (chỉ từ đơn `COMPLETED`) | `(user_id, product_id, order_id)` UNIQUE |
| 12 | `chien_dich` | Landing Page chiến dịch tiếp thị UTM | `slug` UNIQUE |
| 13 | `ma_giam_gia` | Mã giảm giá `%` / tiền cố định, giới hạn lượt dùng (`used_count < usage_limit`) | `code` UNIQUE, `category_id` FK nullable |
| 14 | `flash_sale`, `chi_tiet_flash_sale` | Khung giờ vàng Flash Sale kèm suất giới hạn | `(flash_sale_id, product_id)` UNIQUE |
| 15 | `nhat_ky_email` | Lịch sử gửi / mock Email xác nhận đơn & Abandoned Cart | `user_id` FK nullable |
| 16 | `nhat_ky_su_kien` | Live Event Tracking (`page_view`..`purchase`), thiết bị, IP, UTM | `user_id`, `product_id` FK nullable |
| 17 | `nhat_ky_kiem_toan` | Nhật ký an toàn & kiểm toán (login sai, RBAC 403, checksum VNPay, sửa giá/kho) | `user_id` FK nullable |
| 18 | `yeu_cau_doi_tra` | Yêu cầu Đổi / Trả & Hoàn tiền (RMA), trạng thái kiểm định & hoàn kho tự động | `order_id`, `order_item_id`, `user_id`, `resolved_by_id` FK, `rma_code` UNIQUE |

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
