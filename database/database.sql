-- =============================================================================
-- CƠ SỞ DỮ LIỆU HỆ THỐNG THƯƠNG MẠI ĐIỆN TỬ TAM SÊN PC (TECHFORGE PC)
-- Hệ quản trị CSDL: MySQL 8.0 (InnoDB, utf8mb4_unicode_ci)
-- Quy mô: 18 nhóm thực thể / 20 bảng vật lý / 28 khóa ngoại (Foreign Keys)
-- Cách xem sơ đồ ERD trên MySQL Workbench:
--   1. Chạy toàn bộ file này trong schema `techforge_pc`
--   2. Vào menu Database -> Reverse Engineer để sinh sơ đồ EER Diagram
-- Lưu ý: Toàn bộ tên bảng được đặt bằng tiếng Việt không dấu, đồng bộ 100%
--        với CSDL MySQL thật và `prisma/schema.prisma` (qua @@map).
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `techforge_pc`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE `techforge_pc`;

-- =============================================================================
-- 1. nguoi_dung — Tài khoản người dùng & phân quyền 3 vai trò
-- =============================================================================
CREATE TABLE `nguoi_dung` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh người dùng (CUID)',
    `email` VARCHAR(191) NOT NULL COMMENT 'Địa chỉ email đăng nhập (duy nhất)',
    `password_hash` VARCHAR(191) NOT NULL COMMENT 'Mật khẩu đã mã hóa bằng bcryptjs',
    `full_name` VARCHAR(191) NOT NULL COMMENT 'Họ và tên hiển thị',
    `phone` VARCHAR(191) NULL COMMENT 'Số điện thoại liên hệ / nhận hàng',
    `role` ENUM('CUSTOMER', 'STAFF', 'ADMIN') NOT NULL DEFAULT 'CUSTOMER' COMMENT 'Vai trò: Khách hàng / Nhân viên / Quản trị viên',
    `failed_login_attempts` INTEGER NOT NULL DEFAULT 0 COMMENT 'Số lần đăng nhập sai liên tiếp (chống brute-force)',
    `locked_until` DATETIME(3) NULL COMMENT 'Thời điểm mở khóa tài khoản nếu bị khóa tạm',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT 'Thời điểm tạo tài khoản',
    `updated_at` DATETIME(3) NOT NULL COMMENT 'Thời điểm cập nhật gần nhất',

    UNIQUE INDEX `nguoi_dung_email_key`(`email`),
    INDEX `nguoi_dung_role_idx`(`role`),
    INDEX `nguoi_dung_locked_until_idx`(`locked_until`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Tài khoản người dùng và phân quyền 3 vai trò (CUSTOMER, STAFF, ADMIN)';

-- =============================================================================
-- 2. danh_muc — 11 danh mục sản phẩm (8 linh kiện cốt lõi + 3 ngoại vi)
-- =============================================================================
CREATE TABLE `danh_muc` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh danh mục (CUID)',
    `name` VARCHAR(191) NOT NULL COMMENT 'Tên hiển thị tiếng Việt của danh mục',
    `slug` VARCHAR(191) NOT NULL COMMENT 'Đường dẫn thân thiện SEO (duy nhất)',
    `code` ENUM('CPU', 'MAINBOARD', 'RAM', 'VGA', 'SSD', 'PSU', 'CASE', 'COOLER', 'MONITOR', 'KEYBOARD', 'MOUSE') NOT NULL COMMENT 'Mã kỹ thuật danh mục (duy nhất)',
    `group_type` ENUM('CORE_PC', 'PERIPHERAL') NOT NULL DEFAULT 'CORE_PC' COMMENT 'Nhóm: Linh kiện cốt lõi PC hoặc Thiết bị ngoại vi',
    `display_order` INTEGER NOT NULL DEFAULT 0 COMMENT 'Thứ tự hiển thị trên menu & trang chủ',

    UNIQUE INDEX `danh_muc_slug_key`(`slug`),
    UNIQUE INDEX `danh_muc_code_key`(`code`),
    INDEX `danh_muc_group_type_display_order_idx`(`group_type`, `display_order`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='11 danh mục sản phẩm (8 linh kiện cốt lõi + 3 thiết bị ngoại vi)';

-- =============================================================================
-- 3. san_pham — Sản phẩm linh kiện PC & thiết bị ngoại vi
-- =============================================================================
CREATE TABLE `san_pham` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh sản phẩm (CUID)',
    `category_id` VARCHAR(191) NOT NULL COMMENT 'Khóa ngoại trỏ tới bảng danh_muc',
    `sku` VARCHAR(191) NOT NULL COMMENT 'Mã quản lý kho SKU duy nhất',
    `name` VARCHAR(191) NOT NULL COMMENT 'Tên sản phẩm',
    `slug` VARCHAR(191) NOT NULL COMMENT 'Đường dẫn chi tiết sản phẩm (duy nhất)',
    `brand` VARCHAR(191) NOT NULL COMMENT 'Thương hiệu / hãng sản xuất',
    `cost_price` DECIMAL(15, 2) NOT NULL COMMENT 'Giá vốn nhập kho (VNĐ — ẩn với STAFF)',
    `price` DECIMAL(15, 2) NOT NULL COMMENT 'Giá bán hiện tại (VNĐ)',
    `original_price` DECIMAL(15, 2) NOT NULL COMMENT 'Giá niêm yết gốc trước giảm (VNĐ)',
    `stock` INTEGER NOT NULL DEFAULT 0 COMMENT 'Số lượng tồn kho hiện tại',
    `image_url` VARCHAR(500) NOT NULL COMMENT 'Đường dẫn ảnh đại diện sản phẩm',
    `description` TEXT NOT NULL COMMENT 'Mô tả chi tiết sản phẩm',
    `specs` JSON NOT NULL COMMENT 'Thông số kỹ thuật chuẩn hóa dạng JSON (socket, ramType, tdp...)',
    `rating_avg` DECIMAL(3, 2) NOT NULL DEFAULT 0 COMMENT 'Điểm đánh giá trung bình (0.00 - 5.00)',
    `review_count` INTEGER NOT NULL DEFAULT 0 COMMENT 'Tổng số đánh giá đã xác thực mua hàng',
    `is_active` BOOLEAN NOT NULL DEFAULT true COMMENT 'Trạng thái kinh doanh (true: Đang bán, false: Tạm ẩn)',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT 'Thời điểm thêm sản phẩm',

    UNIQUE INDEX `san_pham_sku_key`(`sku`),
    UNIQUE INDEX `san_pham_slug_key`(`slug`),
    INDEX `san_pham_category_id_is_active_idx`(`category_id`, `is_active`),
    INDEX `san_pham_brand_idx`(`brand`),
    INDEX `san_pham_price_idx`(`price`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Sản phẩm linh kiện PC và thiết bị ngoại vi kèm thông số JSON specs';

-- =============================================================================
-- 4. cau_hinh_pc — Cấu hình Build PC & mã chia sẻ liên kết
-- =============================================================================
CREATE TABLE `cau_hinh_pc` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh cấu hình Build PC (CUID)',
    `user_id` VARCHAR(191) NULL COMMENT 'Chủ sở hữu cấu hình (null nếu khách vãng lai)',
    `share_code` VARCHAR(191) NOT NULL COMMENT 'Mã chia sẻ liên kết cấu hình (duy nhất)',
    `name` VARCHAR(191) NOT NULL COMMENT 'Tên cấu hình PC',
    `segment` ENUM('OFFICE', 'GAMING', 'WORKSTATION') NOT NULL DEFAULT 'OFFICE' COMMENT 'Phân khúc: Văn phòng / Gaming / Đồ họa',
    `total_price` DECIMAL(15, 2) NOT NULL DEFAULT 0 COMMENT 'Tổng giá trị ước tính cấu hình (VNĐ)',
    `total_tdp` INTEGER NOT NULL DEFAULT 0 COMMENT 'Tổng công suất tiêu thụ ước tính (W)',
    `is_compatible` BOOLEAN NOT NULL DEFAULT true COMMENT 'Kết quả kiểm tra tương thích 4 luật kỹ thuật',
    `utm_source` VARCHAR(191) NULL COMMENT 'Nguồn chiến dịch UTM tạo cấu hình',
    `utm_campaign` VARCHAR(191) NULL COMMENT 'Tên chiến dịch UTM tạo cấu hình',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT 'Thời điểm tạo cấu hình',
    `updated_at` DATETIME(3) NOT NULL COMMENT 'Thời điểm cập nhật gần nhất',

    UNIQUE INDEX `cau_hinh_pc_share_code_key`(`share_code`),
    INDEX `cau_hinh_pc_user_id_idx`(`user_id`),
    INDEX `cau_hinh_pc_segment_idx`(`segment`),
    INDEX `cau_hinh_pc_utm_source_idx`(`utm_source`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Cấu hình Build PC và mã chia sẻ liên kết';

-- =============================================================================
-- 5. chi_tiet_cau_hinh_pc — Chi tiết từng linh kiện trong cấu hình Build PC
-- =============================================================================
CREATE TABLE `chi_tiet_cau_hinh_pc` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh dòng cấu hình (CUID)',
    `pc_build_id` VARCHAR(191) NOT NULL COMMENT 'Khóa ngoại trỏ tới bảng cau_hinh_pc',
    `product_id` VARCHAR(191) NOT NULL COMMENT 'Khóa ngoại trỏ tới bảng san_pham',
    `slot_code` ENUM('CPU', 'MAINBOARD', 'RAM', 'VGA', 'SSD', 'PSU', 'CASE', 'COOLER', 'MONITOR', 'KEYBOARD', 'MOUSE') NOT NULL COMMENT 'Vị trí khe linh kiện trong bộ PC',
    `quantity` INTEGER NOT NULL DEFAULT 1 COMMENT 'Số lượng linh kiện trong khe này',

    INDEX `chi_tiet_cau_hinh_pc_pc_build_id_idx`(`pc_build_id`),
    INDEX `chi_tiet_cau_hinh_pc_product_id_idx`(`product_id`),
    UNIQUE INDEX `chi_tiet_cau_hinh_pc_pc_build_id_product_id_key`(`pc_build_id`, `product_id`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Chi tiết từng linh kiện trong cấu hình Build PC';

-- =============================================================================
-- 6. gio_hang — Giỏ hàng lưu DB phục vụ nhắc giỏ bỏ quên (Abandoned Cart)
-- =============================================================================
CREATE TABLE `gio_hang` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh giỏ hàng (CUID)',
    `user_id` VARCHAR(191) NOT NULL COMMENT 'Chủ sở hữu giỏ hàng (1-1 với nguoi_dung)',
    `updated_at` DATETIME(3) NOT NULL COMMENT 'Thời điểm thay đổi giỏ hàng gần nhất',
    `abandoned_email_sent_at` DATETIME(3) NULL COMMENT 'Thời điểm đã gửi email nhắc giỏ bỏ quên',

    UNIQUE INDEX `gio_hang_user_id_key`(`user_id`),
    INDEX `gio_hang_updated_at_abandoned_email_sent_at_idx`(`updated_at`, `abandoned_email_sent_at`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Giỏ hàng lưu CSDL phục vụ nhắc giỏ bỏ quên (Abandoned Cart)';

-- =============================================================================
-- 7. chi_tiet_gio_hang — Chi tiết từng sản phẩm trong giỏ hàng
-- =============================================================================
CREATE TABLE `chi_tiet_gio_hang` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh dòng giỏ hàng (CUID)',
    `cart_id` VARCHAR(191) NOT NULL COMMENT 'Khóa ngoại trỏ tới bảng gio_hang',
    `product_id` VARCHAR(191) NOT NULL COMMENT 'Khóa ngoại trỏ tới bảng san_pham',
    `quantity` INTEGER NOT NULL DEFAULT 1 COMMENT 'Số lượng sản phẩm trong giỏ',

    INDEX `chi_tiet_gio_hang_cart_id_idx`(`cart_id`),
    INDEX `chi_tiet_gio_hang_product_id_idx`(`product_id`),
    UNIQUE INDEX `chi_tiet_gio_hang_cart_id_product_id_key`(`cart_id`, `product_id`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Chi tiết từng sản phẩm trong giỏ hàng';

-- =============================================================================
-- 8. don_hang — Đơn hàng, địa chỉ giao hàng, tọa độ Leaflet & UTM
-- =============================================================================
CREATE TABLE `don_hang` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh đơn hàng (CUID)',
    `order_code` VARCHAR(191) NOT NULL COMMENT 'Mã đơn hàng hiển thị (dạng TFO-YYYYMMDD-XXXX)',
    `user_id` VARCHAR(191) NOT NULL COMMENT 'Khách hàng đặt đơn (trỏ tới nguoi_dung)',
    `status` ENUM('PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'PENDING' COMMENT 'Trạng thái: Chờ duyệt / Đã xác nhận / Đang giao / Hoàn thành / Đã hủy',
    `subtotal` DECIMAL(15, 2) NOT NULL COMMENT 'Tạm tính tiền hàng (VNĐ)',
    `discount_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0 COMMENT 'Số tiền giảm từ mã giảm giá (VNĐ)',
    `shipping_fee` DECIMAL(15, 2) NOT NULL DEFAULT 0 COMMENT 'Phí vận chuyển tính theo khoảng cách (VNĐ)',
    `total_amount` DECIMAL(15, 2) NOT NULL COMMENT 'Tổng tiền thanh toán cuối cùng (VNĐ)',
    `voucher_id` VARCHAR(191) NULL COMMENT 'Mã giảm giá đã áp dụng (trỏ tới ma_giam_gia)',
    `pc_build_id` VARCHAR(191) NULL COMMENT 'Cấu hình Build PC chuyển đổi thành đơn (nếu có)',
    `shipping_address` TEXT NOT NULL COMMENT 'Địa chỉ giao hàng chi tiết',
    `province` VARCHAR(191) NOT NULL COMMENT 'Tỉnh / Thành phố nhận hàng',
    `lat` DOUBLE NOT NULL COMMENT 'Vĩ độ giao hàng (vẽ bản đồ Leaflet)',
    `lng` DOUBLE NOT NULL COMMENT 'Kinh độ giao hàng (vẽ bản đồ Leaflet)',
    `distance_km` DECIMAL(8, 2) NOT NULL DEFAULT 0 COMMENT 'Khoảng cách giao hàng từ kho TP.HCM (km)',
    `utm_source` VARCHAR(191) NULL COMMENT 'Nguồn tiếp thị UTM dẫn đến đơn hàng',
    `utm_medium` VARCHAR(191) NULL COMMENT 'Kênh tiếp thị UTM',
    `utm_campaign` VARCHAR(191) NULL COMMENT 'Chiến dịch tiếp thị UTM',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT 'Thời điểm đặt hàng',

    UNIQUE INDEX `don_hang_order_code_key`(`order_code`),
    INDEX `don_hang_user_id_created_at_idx`(`user_id`, `created_at`),
    INDEX `don_hang_status_created_at_idx`(`status`, `created_at`),
    INDEX `don_hang_province_idx`(`province`),
    INDEX `don_hang_utm_source_idx`(`utm_source`),
    INDEX `don_hang_voucher_id_idx`(`voucher_id`),
    INDEX `don_hang_pc_build_id_idx`(`pc_build_id`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Đơn hàng, địa chỉ giao hàng, tọa độ Leaflet và nguồn UTM';

-- =============================================================================
-- 9. chi_tiet_don_hang — Dòng đơn hàng kèm giá vốn tại thời điểm mua
-- =============================================================================
CREATE TABLE `chi_tiet_don_hang` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh dòng đơn hàng (CUID)',
    `order_id` VARCHAR(191) NOT NULL COMMENT 'Khóa ngoại trỏ tới bảng don_hang',
    `product_id` VARCHAR(191) NOT NULL COMMENT 'Khóa ngoại trỏ tới bảng san_pham',
    `quantity` INTEGER NOT NULL DEFAULT 1 COMMENT 'Số lượng đặt mua',
    `unit_price` DECIMAL(15, 2) NOT NULL COMMENT 'Đơn giá bán tại thời điểm đặt hàng (VNĐ)',
    `cost_price_snapshot` DECIMAL(15, 2) NOT NULL COMMENT 'Giá vốn lưu vết tại thời điểm đặt (tính lãi gộp BI)',

    INDEX `chi_tiet_don_hang_order_id_idx`(`order_id`),
    INDEX `chi_tiet_don_hang_product_id_idx`(`product_id`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Chi tiết dòng đơn hàng kèm giá vốn tại thời điểm mua';

-- =============================================================================
-- 10. thanh_toan — Giao dịch VNPay / VietQR / Trả góp / COD
-- =============================================================================
CREATE TABLE `thanh_toan` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh giao dịch (CUID)',
    `order_id` VARCHAR(191) NOT NULL COMMENT 'Khóa ngoại trỏ tới bảng don_hang',
    `payment_method` ENUM('VNPAY', 'VIETQR', 'INSTALLMENT', 'COD') NOT NULL COMMENT 'Phương thức: VNPay / VietQR / Trả góp / COD',
    `amount` DECIMAL(15, 2) NOT NULL COMMENT 'Số tiền giao dịch (VNĐ)',
    `transaction_ref` VARCHAR(191) NULL COMMENT 'Mã tham chiếu giao dịch duy nhất từ cổng thanh toán',
    `vnp_secure_hash` VARCHAR(256) NULL COMMENT 'Chữ ký HMAC đối chiếu toàn vẹn VNPay',
    `installment_months` INTEGER NULL COMMENT 'Kỳ hạn trả góp (3 / 6 / 9 / 12 tháng)',
    `monthly_payment` DECIMAL(15, 2) NULL COMMENT 'Số tiền trả góp mỗi tháng (VNĐ)',
    `payment_status` ENUM('PENDING', 'PAID', 'FAILED') NOT NULL DEFAULT 'PENDING' COMMENT 'Trạng thái: Chờ thanh toán / Đã thanh toán / Thất bại',
    `paid_at` DATETIME(3) NULL COMMENT 'Thời điểm thanh toán thành công',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT 'Thời điểm khởi tạo giao dịch',

    UNIQUE INDEX `thanh_toan_transaction_ref_key`(`transaction_ref`),
    INDEX `thanh_toan_order_id_idx`(`order_id`),
    INDEX `thanh_toan_payment_status_payment_method_idx`(`payment_status`, `payment_method`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Giao dịch thanh toán VNPay, VietQR, Trả góp và COD';

-- =============================================================================
-- 11. chung_tu_so — Báo giá PDF & Hóa đơn ký số SHA-256 / HMAC-SHA256
-- =============================================================================
CREATE TABLE `chung_tu_so` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh chứng từ (CUID)',
    `doc_code` VARCHAR(191) NOT NULL COMMENT 'Mã chứng từ duy nhất (QT-... hoặc INV-...)',
    `doc_type` ENUM('BUILD_QUOTE', 'ORDER_INVOICE') NOT NULL COMMENT 'Loại chứng từ: Báo giá Build PC hoặc Hóa đơn đơn hàng',
    `user_id` VARCHAR(191) NULL COMMENT 'Người tạo/sở hữu chứng từ (trỏ tới nguoi_dung)',
    `reference_id` VARCHAR(191) NOT NULL COMMENT 'ID cấu hình hoặc đơn hàng được liên kết',
    `payload_json` JSON NOT NULL COMMENT 'Dữ liệu gốc snapshot tại thời điểm phát hành PDF',
    `payload_hash` VARCHAR(64) NOT NULL COMMENT 'Mã băm SHA-256 kiểm tra toàn vẹn nội dung',
    `digital_signature` TEXT NOT NULL COMMENT 'Chữ ký số HMAC-SHA256 chống làm giả chứng từ',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT 'Thời điểm phát hành chứng từ',

    UNIQUE INDEX `chung_tu_so_doc_code_key`(`doc_code`),
    INDEX `chung_tu_so_doc_type_reference_id_idx`(`doc_type`, `reference_id`),
    INDEX `chung_tu_so_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Chứng từ PDF (báo giá, hóa đơn) ký số SHA-256 và HMAC-SHA256';

-- =============================================================================
-- 12. danh_gia — Đánh giá sản phẩm đã xác thực mua hàng (Verified Purchase)
-- =============================================================================
CREATE TABLE `danh_gia` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh đánh giá (CUID)',
    `user_id` VARCHAR(191) NOT NULL COMMENT 'Người đánh giá (trỏ tới nguoi_dung)',
    `product_id` VARCHAR(191) NOT NULL COMMENT 'Sản phẩm được đánh giá (trỏ tới san_pham)',
    `order_id` VARCHAR(191) NOT NULL COMMENT 'Đơn hàng COMPLETED xác thực quyền đánh giá',
    `rating` INTEGER NOT NULL COMMENT 'Số sao đánh giá (1 - 5)',
    `comment` TEXT NOT NULL COMMENT 'Nội dung nhận xét của khách hàng',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT 'Thời điểm gửi đánh giá',

    INDEX `danh_gia_product_id_created_at_idx`(`product_id`, `created_at`),
    INDEX `danh_gia_order_id_idx`(`order_id`),
    UNIQUE INDEX `danh_gia_user_id_product_id_order_id_key`(`user_id`, `product_id`, `order_id`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Đánh giá sản phẩm xác thực từ đơn hàng đã hoàn thành';

-- =============================================================================
-- 13. chien_dich — Chiến dịch tiếp thị Landing Page UTM
-- =============================================================================
CREATE TABLE `chien_dich` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh chiến dịch (CUID)',
    `slug` VARCHAR(191) NOT NULL COMMENT 'Đường dẫn Landing Page (duy nhất)',
    `name` VARCHAR(191) NOT NULL COMMENT 'Tên chiến dịch quảng cáo',
    `banner_url` VARCHAR(500) NOT NULL COMMENT 'Đường dẫn ảnh banner chiến dịch',
    `description` TEXT NOT NULL COMMENT 'Mô tả chương trình ưu đãi',
    `utm_campaign` VARCHAR(191) NOT NULL COMMENT 'Mã định danh utm_campaign dùng đo lường BI',
    `discount_badge` VARCHAR(191) NOT NULL COMMENT 'Nhãn mức giảm nổi bật (vd: GIẢM 15%)',
    `start_at` DATETIME(3) NOT NULL COMMENT 'Thời gian bắt đầu chiến dịch',
    `end_at` DATETIME(3) NOT NULL COMMENT 'Thời gian kết thúc chiến dịch',
    `is_active` BOOLEAN NOT NULL DEFAULT true COMMENT 'Trạng thái bật/tắt chiến dịch',

    UNIQUE INDEX `chien_dich_slug_key`(`slug`),
    INDEX `chien_dich_utm_campaign_idx`(`utm_campaign`),
    INDEX `chien_dich_is_active_start_at_end_at_idx`(`is_active`, `start_at`, `end_at`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Chiến dịch tiếp thị Landing Page gắn mã UTM';

-- =============================================================================
-- 14. ma_giam_gia — Mã giảm giá (Voucher) có giới hạn lượt dùng
-- =============================================================================
CREATE TABLE `ma_giam_gia` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh voucher (CUID)',
    `code` VARCHAR(191) NOT NULL COMMENT 'Mã nhập tại giỏ hàng (duy nhất, viết hoa)',
    `discount_type` ENUM('PERCENT', 'FIXED') NOT NULL COMMENT 'Loại giảm: Theo phần trăm (%) hoặc số tiền cố định',
    `discount_value` DECIMAL(15, 2) NOT NULL COMMENT 'Giá trị giảm (% hoặc VNĐ)',
    `min_order_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0 COMMENT 'Giá trị đơn hàng tối thiểu để áp dụng (VNĐ)',
    `max_discount` DECIMAL(15, 2) NULL COMMENT 'Mức giảm tối đa nếu giảm theo % (VNĐ)',
    `category_id` VARCHAR(191) NULL COMMENT 'Danh mục áp dụng riêng (null = áp dụng toàn đơn)',
    `usage_limit` INTEGER NOT NULL DEFAULT 100 COMMENT 'Tổng số lượt sử dụng tối đa',
    `used_count` INTEGER NOT NULL DEFAULT 0 COMMENT 'Số lượt đã sử dụng thực tế',
    `start_at` DATETIME(3) NOT NULL COMMENT 'Thời gian bắt đầu hiệu lực',
    `end_at` DATETIME(3) NOT NULL COMMENT 'Thời gian hết hạn',
    `is_active` BOOLEAN NOT NULL DEFAULT true COMMENT 'Trạng thái kích hoạt mã',

    UNIQUE INDEX `ma_giam_gia_code_key`(`code`),
    INDEX `ma_giam_gia_is_active_start_at_end_at_idx`(`is_active`, `start_at`, `end_at`),
    INDEX `ma_giam_gia_category_id_idx`(`category_id`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Mã giảm giá theo phần trăm hoặc tiền cố định có giới hạn lượt';

-- =============================================================================
-- 15. flash_sale — Chương trình khung giờ vàng Flash Sale
-- =============================================================================
CREATE TABLE `flash_sale` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh chương trình Flash Sale (CUID)',
    `name` VARCHAR(191) NOT NULL COMMENT 'Tên khung giờ Flash Sale',
    `start_at` DATETIME(3) NOT NULL COMMENT 'Thời điểm mở bán',
    `end_at` DATETIME(3) NOT NULL COMMENT 'Thời điểm kết thúc',
    `is_active` BOOLEAN NOT NULL DEFAULT true COMMENT 'Trạng thái kích hoạt',

    INDEX `flash_sale_is_active_start_at_end_at_idx`(`is_active`, `start_at`, `end_at`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Chương trình khung giờ vàng Flash Sale';

-- =============================================================================
-- 16. chi_tiet_flash_sale — Sản phẩm áp dụng & suất bán Flash Sale
-- =============================================================================
CREATE TABLE `chi_tiet_flash_sale` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh dòng Flash Sale (CUID)',
    `flash_sale_id` VARCHAR(191) NOT NULL COMMENT 'Khóa ngoại trỏ tới bảng flash_sale',
    `product_id` VARCHAR(191) NOT NULL COMMENT 'Khóa ngoại trỏ tới bảng san_pham',
    `sale_price` DECIMAL(15, 2) NOT NULL COMMENT 'Giá ưu đãi trong khung giờ vàng (VNĐ)',
    `stock_limit` INTEGER NOT NULL COMMENT 'Số lượng suất bán giới hạn',
    `sold_count` INTEGER NOT NULL DEFAULT 0 COMMENT 'Số lượng suất đã bán',

    INDEX `chi_tiet_flash_sale_flash_sale_id_idx`(`flash_sale_id`),
    INDEX `chi_tiet_flash_sale_product_id_idx`(`product_id`),
    UNIQUE INDEX `chi_tiet_flash_sale_flash_sale_id_product_id_key`(`flash_sale_id`, `product_id`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Sản phẩm áp dụng và suất bán trong khung giờ Flash Sale';

-- =============================================================================
-- 17. nhat_ky_email — Nhật ký gửi Email xác nhận đơn & nhắc giỏ bỏ quên
-- =============================================================================
CREATE TABLE `nhat_ky_email` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh bản ghi email (CUID)',
    `user_id` VARCHAR(191) NULL COMMENT 'Người nhận (trỏ tới nguoi_dung)',
    `to_email` VARCHAR(191) NOT NULL COMMENT 'Địa chỉ email người nhận',
    `email_type` ENUM('ORDER_CONFIRM', 'ABANDONED_CART') NOT NULL COMMENT 'Loại email: Xác nhận đơn / Nhắc giỏ bỏ quên',
    `subject` VARCHAR(191) NOT NULL COMMENT 'Tiêu đề email',
    `status` ENUM('SENT', 'FAILED', 'MOCKED') NOT NULL DEFAULT 'MOCKED' COMMENT 'Trạng thái gửi: Đã gửi / Thất bại / Giả lập',
    `sent_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT 'Thời điểm gửi',

    INDEX `nhat_ky_email_user_id_idx`(`user_id`),
    INDEX `nhat_ky_email_email_type_sent_at_idx`(`email_type`, `sent_at`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Nhật ký gửi email xác nhận đơn hàng và nhắc giỏ bỏ quên';

-- =============================================================================
-- 18. nhat_ky_su_kien — Nhật ký sự kiện hành vi (Funnel BI & phát hiện click ảo)
-- =============================================================================
CREATE TABLE `nhat_ky_su_kien` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh sự kiện (CUID)',
    `session_id` VARCHAR(191) NOT NULL COMMENT 'Mã phiên truy cập của người dùng',
    `user_id` VARCHAR(191) NULL COMMENT 'Tài khoản (null nếu khách chưa đăng nhập)',
    `event_type` ENUM('page_view', 'product_view', 'build_pc_start', 'add_to_cart', 'begin_checkout', 'purchase') NOT NULL COMMENT 'Loại hành vi trong phễu chuyển đổi',
    `product_id` VARCHAR(191) NULL COMMENT 'Sản phẩm liên quan đến sự kiện (nếu có)',
    `utm_source` VARCHAR(191) NULL COMMENT 'Nguồn chiến dịch UTM',
    `utm_medium` VARCHAR(191) NULL COMMENT 'Kênh tiếp thị UTM',
    `utm_campaign` VARCHAR(191) NULL COMMENT 'Tên chiến dịch UTM',
    `device_type` ENUM('Desktop', 'Mobile') NOT NULL DEFAULT 'Desktop' COMMENT 'Loại thiết bị truy cập',
    `ip_address` VARCHAR(64) NOT NULL COMMENT 'Địa chỉ IP (phục vụ phát hiện click ảo)',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT 'Thời điểm ghi nhận sự kiện',

    INDEX `nhat_ky_su_kien_event_type_created_at_idx`(`event_type`, `created_at`),
    INDEX `nhat_ky_su_kien_session_id_idx`(`session_id`),
    INDEX `nhat_ky_su_kien_utm_source_created_at_idx`(`utm_source`, `created_at`),
    INDEX `nhat_ky_su_kien_ip_address_event_type_created_at_idx`(`ip_address`, `event_type`, `created_at`),
    INDEX `nhat_ky_su_kien_user_id_idx`(`user_id`),
    INDEX `nhat_ky_su_kien_product_id_idx`(`product_id`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Nhật ký sự kiện hành vi người dùng (phễu chuyển đổi & UTM)';

-- =============================================================================
-- 19. nhat_ky_kiem_toan — Giám sát an toàn vận hành & kiểm toán thao tác
-- =============================================================================
CREATE TABLE `nhat_ky_kiem_toan` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh bản ghi kiểm toán (CUID)',
    `user_id` VARCHAR(191) NULL COMMENT 'Người thực hiện thao tác (trỏ tới nguoi_dung)',
    `role` VARCHAR(191) NULL COMMENT 'Vai trò tại thời điểm thực hiện',
    `action` VARCHAR(191) NOT NULL COMMENT 'Tên hành động (vd: ORDER_STATUS_UPDATED, RMA_CREATED)',
    `target_resource` VARCHAR(191) NOT NULL COMMENT 'Tài nguyên hoặc mã đối tượng bị tác động',
    `ip_address` VARCHAR(64) NULL COMMENT 'Địa chỉ IP gửi yêu cầu',
    `status` ENUM('SUCCESS', 'FAILURE', 'WARNING') NOT NULL DEFAULT 'SUCCESS' COMMENT 'Mức kết quả: Thành công / Thất bại / Cảnh báo',
    `details` TEXT NULL COMMENT 'Chi tiết thay đổi hoặc nguyên nhân lỗi',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT 'Thời điểm ghi log',

    INDEX `nhat_ky_kiem_toan_action_created_at_idx`(`action`, `created_at`),
    INDEX `nhat_ky_kiem_toan_status_created_at_idx`(`status`, `created_at`),
    INDEX `nhat_ky_kiem_toan_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Nhật ký kiểm toán bảo mật và thao tác nhạy cảm';

-- =============================================================================
-- 20. yeu_cau_doi_tra — Yêu cầu Đổi / Trả & Hoàn tiền (RMA)
-- =============================================================================
CREATE TABLE `yeu_cau_doi_tra` (
    `id` VARCHAR(191) NOT NULL COMMENT 'Mã định danh yêu cầu đổi trả (CUID)',
    `rma_code` VARCHAR(191) NOT NULL COMMENT 'Mã phiếu RMA duy nhất (dạng RMA-YYYY-XXXXXX)',
    `order_id` VARCHAR(191) NOT NULL COMMENT 'Đơn hàng gốc (trỏ tới don_hang)',
    `order_item_id` VARCHAR(191) NOT NULL COMMENT 'Dòng sản phẩm cần đổi/trả (trỏ tới chi_tiet_don_hang)',
    `user_id` VARCHAR(191) NOT NULL COMMENT 'Khách hàng gửi yêu cầu (trỏ tới nguoi_dung)',
    `type` ENUM('RETURN_REFUND', 'EXCHANGE') NOT NULL DEFAULT 'RETURN_REFUND' COMMENT 'Hình thức: Trả hàng hoàn tiền hoặc Đổi mới 1-1',
    `reason` ENUM('DEFECTIVE', 'WRONG_ITEM', 'DAMAGED_SHIPPING', 'NOT_COMPATIBLE', 'CHANGE_OF_MIND') NOT NULL COMMENT 'Lý do đổi trả sản phẩm',
    `quantity` INTEGER NOT NULL DEFAULT 1 COMMENT 'Số lượng sản phẩm yêu cầu đổi/trả',
    `refund_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0 COMMENT 'Số tiền hoàn dự kiến (VNĐ)',
    `customer_note` TEXT NULL COMMENT 'Mô tả tình trạng lỗi từ phía khách hàng',
    `status` ENUM('PENDING', 'INSPECTING', 'APPROVED', 'COMPLETED', 'REJECTED') NOT NULL DEFAULT 'PENDING' COMMENT 'Trạng thái: Chờ duyệt / Kiểm tra / Chấp nhận / Hoàn tất / Từ chối',
    `staff_note` TEXT NULL COMMENT 'Ghi chú phản hồi từ nhân viên/kỹ thuật viên',
    `restocked` BOOLEAN NOT NULL DEFAULT false COMMENT 'Đã cộng lại tồn kho sau khi thu hồi hay chưa',
    `resolved_by_id` VARCHAR(191) NULL COMMENT 'Nhân viên/Admin xử lý yêu cầu (trỏ tới nguoi_dung)',
    `resolved_at` DATETIME(3) NULL COMMENT 'Thời điểm hoàn tất hoặc từ chối xử lý',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT 'Thời điểm khách gửi yêu cầu',
    `updated_at` DATETIME(3) NOT NULL COMMENT 'Thời điểm cập nhật trạng thái gần nhất',

    UNIQUE INDEX `yeu_cau_doi_tra_rma_code_key`(`rma_code`),
    INDEX `yeu_cau_doi_tra_user_id_created_at_idx`(`user_id`, `created_at`),
    INDEX `yeu_cau_doi_tra_status_created_at_idx`(`status`, `created_at`),
    INDEX `yeu_cau_doi_tra_order_id_idx`(`order_id`),
    INDEX `yeu_cau_doi_tra_order_item_id_idx`(`order_item_id`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  COMMENT='Yêu cầu đổi trả sản phẩm và hoàn tiền (RMA)';

-- =============================================================================
-- RÀNG BUỘC KHÓA NGOẠI (28 FOREIGN KEYS)
-- =============================================================================
ALTER TABLE `san_pham` ADD CONSTRAINT `san_pham_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `danh_muc`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `cau_hinh_pc` ADD CONSTRAINT `cau_hinh_pc_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `chi_tiet_cau_hinh_pc` ADD CONSTRAINT `chi_tiet_cau_hinh_pc_pc_build_id_fkey` FOREIGN KEY (`pc_build_id`) REFERENCES `cau_hinh_pc`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `chi_tiet_cau_hinh_pc` ADD CONSTRAINT `chi_tiet_cau_hinh_pc_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `san_pham`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `gio_hang` ADD CONSTRAINT `gio_hang_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `chi_tiet_gio_hang` ADD CONSTRAINT `chi_tiet_gio_hang_cart_id_fkey` FOREIGN KEY (`cart_id`) REFERENCES `gio_hang`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `chi_tiet_gio_hang` ADD CONSTRAINT `chi_tiet_gio_hang_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `san_pham`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `don_hang` ADD CONSTRAINT `don_hang_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `don_hang` ADD CONSTRAINT `don_hang_voucher_id_fkey` FOREIGN KEY (`voucher_id`) REFERENCES `ma_giam_gia`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `don_hang` ADD CONSTRAINT `don_hang_pc_build_id_fkey` FOREIGN KEY (`pc_build_id`) REFERENCES `cau_hinh_pc`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `chi_tiet_don_hang` ADD CONSTRAINT `chi_tiet_don_hang_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `don_hang`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `chi_tiet_don_hang` ADD CONSTRAINT `chi_tiet_don_hang_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `san_pham`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `thanh_toan` ADD CONSTRAINT `thanh_toan_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `don_hang`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `chung_tu_so` ADD CONSTRAINT `chung_tu_so_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `danh_gia` ADD CONSTRAINT `danh_gia_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `danh_gia` ADD CONSTRAINT `danh_gia_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `san_pham`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `danh_gia` ADD CONSTRAINT `danh_gia_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `don_hang`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `ma_giam_gia` ADD CONSTRAINT `ma_giam_gia_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `danh_muc`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `chi_tiet_flash_sale` ADD CONSTRAINT `chi_tiet_flash_sale_flash_sale_id_fkey` FOREIGN KEY (`flash_sale_id`) REFERENCES `flash_sale`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `chi_tiet_flash_sale` ADD CONSTRAINT `chi_tiet_flash_sale_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `san_pham`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `nhat_ky_email` ADD CONSTRAINT `nhat_ky_email_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `nhat_ky_su_kien` ADD CONSTRAINT `nhat_ky_su_kien_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `nhat_ky_su_kien` ADD CONSTRAINT `nhat_ky_su_kien_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `san_pham`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `nhat_ky_kiem_toan` ADD CONSTRAINT `nhat_ky_kiem_toan_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `yeu_cau_doi_tra` ADD CONSTRAINT `yeu_cau_doi_tra_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `don_hang`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `yeu_cau_doi_tra` ADD CONSTRAINT `yeu_cau_doi_tra_order_item_id_fkey` FOREIGN KEY (`order_item_id`) REFERENCES `chi_tiet_don_hang`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `yeu_cau_doi_tra` ADD CONSTRAINT `yeu_cau_doi_tra_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `yeu_cau_doi_tra` ADD CONSTRAINT `yeu_cau_doi_tra_resolved_by_id_fkey` FOREIGN KEY (`resolved_by_id`) REFERENCES `nguoi_dung`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
