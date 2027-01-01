-- =============================================================================
-- TechForge PC (Nhóm 08 - Đề tài A-3) - MySQL 8.0 Schema & Views cho Workbench
-- Hướng dẫn: Mở file này trong MySQL Workbench -> nhấn Execute (biểu tượng tia sét)
-- =============================================================================
-- TỪ ĐIỂN 12 BẢNG (TÊN BẢNG -> Ý NGHĨA TIẾNG VIỆT ĐỂ DỄ TRUY VẤN):
--   1. User        -> Người dùng & Phân quyền (CUSTOMER / STAFF / ADMIN)
--   2. Category    -> Danh mục 8 nhóm linh kiện PC (CPU, MAINBOARD, RAM, VGA, SSD, PSU, CASE, COOLER)
--   3. Product     -> Sản phẩm linh kiện (giá vốn, giá bán, tồn kho, đánh giá)
--   4. ProductSpec -> Thông số kỹ thuật phần cứng (Socket, RAM, TDP, chiều dài VGA...)
--   5. PcBuild     -> Cấu hình Build PC khách/hệ thống tạo & mã chia sẻ link
--   6. PcBuildItem -> Chi tiết từng linh kiện trong mỗi cấu hình PcBuild
--   7. Quotation   -> Báo giá PDF ký số RSA-2048, băm SHA-256 & mã xác thực QR
--   8. Order       -> Đơn đặt hàng (trạng thái, giao nhận, thanh toán, nguồn UTM)
--   9. OrderItem   -> Chi tiết từng sản phẩm & giá bán/giá vốn trong đơn hàng
--  10. Payment     -> Giao dịch thanh toán VNPay / COD / Trả góp & trạng thái checksum
--  11. EventLog    -> Nhật ký hành vi người dùng (phễu chuyển đổi & traffic UTM)
--  12. SecurityLog -> Nhật ký cảnh báo bảo mật (login sai, RBAC 403, sai checksum VNPay)
--
-- TỪ ĐIỂN 4 VIEWS (BẢNG ẢO TRA CỨU NHANH):
--   * v_products         -> Danh sách sản phẩm kèm danh mục + thông số kỹ thuật
--   * v_orders           -> Danh sách đơn hàng kèm trạng thái thanh toán VNPay/COD
--   * v_category_revenue -> Doanh thu, giá vốn & lợi nhuận gộp theo từng danh mục
--   * v_funnel_summary   -> Thống kê phễu chuyển đổi sự kiện (EventLog)
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `techforge_pc`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE `techforge_pc`;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `SecurityLog`;
DROP TABLE IF EXISTS `EventLog`;
DROP TABLE IF EXISTS `Payment`;
DROP TABLE IF EXISTS `OrderItem`;
DROP TABLE IF EXISTS `Order`;
DROP TABLE IF EXISTS `Quotation`;
DROP TABLE IF EXISTS `PcBuildItem`;
DROP TABLE IF EXISTS `PcBuild`;
DROP TABLE IF EXISTS `ProductSpec`;
DROP TABLE IF EXISTS `Product`;
DROP TABLE IF EXISTS `Category`;
DROP TABLE IF EXISTS `User`;

-- 1. Bảng User: Lưu tài khoản Người dùng & Phân quyền RBAC (Khách hàng / Nhân viên / Admin)
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `role` ENUM('CUSTOMER', 'STAFF', 'ADMIN') NOT NULL DEFAULT 'CUSTOMER',
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    INDEX `User_role_idx`(`role`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT = 'Người dùng & Phân quyền (CUSTOMER, STAFF, ADMIN)';

-- 2. Bảng Category: Lưu 8 danh mục linh kiện phần cứng PC chuẩn hóa
CREATE TABLE `Category` (
    `id` VARCHAR(191) NOT NULL,
    `code` ENUM('CPU', 'MAINBOARD', 'RAM', 'VGA', 'SSD', 'PSU', 'CASE', 'COOLER') NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Category_code_key`(`code`),
    UNIQUE INDEX `Category_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT = 'Danh mục 8 nhóm linh kiện PC';

-- 3. Bảng Product: Lưu thông tin Sản phẩm linh kiện (SKU, giá vốn, giá bán, tồn kho)
CREATE TABLE `Product` (
    `id` VARCHAR(191) NOT NULL,
    `sku` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `brand` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `imageUrl` VARCHAR(500) NULL,
    `costPrice` DECIMAL(14, 2) NOT NULL,
    `salePrice` DECIMAL(14, 2) NOT NULL,
    `stockQty` INTEGER NOT NULL DEFAULT 0,
    `ratingAvg` DOUBLE NOT NULL DEFAULT 0,
    `reviewCount` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `categoryId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Product_sku_key`(`sku`),
    UNIQUE INDEX `Product_slug_key`(`slug`),
    INDEX `Product_categoryId_idx`(`categoryId`),
    INDEX `Product_isActive_salePrice_idx`(`isActive`, `salePrice`),
    PRIMARY KEY (`id`),
    CONSTRAINT `Product_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `Category`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT = 'Sản phẩm linh kiện PC (giá vốn, giá bán, tồn kho)';

-- 4. Bảng ProductSpec: Lưu Thông số kỹ thuật chi tiết để kiểm tra tương thích Build PC
CREATE TABLE `ProductSpec` (
    `id` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `socket` VARCHAR(191) NULL,
    `ramType` VARCHAR(191) NULL,
    `ramSlots` INTEGER NULL,
    `maxRamGb` INTEGER NULL,
    `ramCapacityGb` INTEGER NULL,
    `tdpWatt` INTEGER NULL,
    `psuWattage` INTEGER NULL,
    `formFactor` VARCHAR(191) NULL,
    `vgaLengthMm` INTEGER NULL,
    `caseMaxVgaMm` INTEGER NULL,
    `specJson` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ProductSpec_productId_key`(`productId`),
    INDEX `ProductSpec_socket_idx`(`socket`),
    INDEX `ProductSpec_ramType_idx`(`ramType`),
    PRIMARY KEY (`id`),
    CONSTRAINT `ProductSpec_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT = 'Thông số kỹ thuật linh kiện (Socket, RAM, TDP, kích thước)';

-- 5. Bảng PcBuild: Lưu Cấu hình máy tính Build PC & link chia sẻ (shareCode)
CREATE TABLE `PcBuild` (
    `id` VARCHAR(191) NOT NULL,
    `buildName` VARCHAR(191) NOT NULL,
    `shareCode` VARCHAR(191) NOT NULL,
    `targetSegment` ENUM('GAMING', 'WORKSTATION', 'OFFICE') NOT NULL DEFAULT 'OFFICE',
    `totalPrice` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `totalWattage` INTEGER NOT NULL DEFAULT 0,
    `isCompatible` BOOLEAN NOT NULL DEFAULT true,
    `userId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `PcBuild_shareCode_key`(`shareCode`),
    INDEX `PcBuild_userId_idx`(`userId`),
    INDEX `PcBuild_targetSegment_idx`(`targetSegment`),
    PRIMARY KEY (`id`),
    CONSTRAINT `PcBuild_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT = 'Cấu hình Build PC & mã chia sẻ cấu hình';

-- 6. Bảng PcBuildItem: Lưu danh sách từng linh kiện thuộc một cấu hình PcBuild
CREATE TABLE `PcBuildItem` (
    `id` VARCHAR(191) NOT NULL,
    `buildId` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `slotRole` ENUM('CPU', 'MAINBOARD', 'RAM', 'VGA', 'SSD', 'PSU', 'CASE', 'COOLER') NOT NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PcBuildItem_buildId_idx`(`buildId`),
    UNIQUE INDEX `PcBuildItem_buildId_productId_key`(`buildId`, `productId`),
    PRIMARY KEY (`id`),
    CONSTRAINT `PcBuildItem_buildId_fkey` FOREIGN KEY (`buildId`) REFERENCES `PcBuild`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `PcBuildItem_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT = 'Chi tiết linh kiện theo từng slot trong PcBuild';

-- 7. Bảng Quotation: Lưu Báo giá PDF ký số RSA-2048, mã băm SHA-256 & mã QR xác thực
CREATE TABLE `Quotation` (
    `id` VARCHAR(191) NOT NULL,
    `verifyCode` VARCHAR(191) NOT NULL,
    `buildId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `customerName` VARCHAR(191) NULL,
    `customerEmail` VARCHAR(191) NULL,
    `totalAmount` DECIMAL(14, 2) NOT NULL,
    `docHashSha256` VARCHAR(191) NOT NULL,
    `digitalSignature` TEXT NOT NULL,
    `publicKeyId` VARCHAR(191) NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `isRevoked` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Quotation_verifyCode_key`(`verifyCode`),
    INDEX `Quotation_buildId_idx`(`buildId`),
    INDEX `Quotation_userId_idx`(`userId`),
    PRIMARY KEY (`id`),
    CONSTRAINT `Quotation_buildId_fkey` FOREIGN KEY (`buildId`) REFERENCES `PcBuild`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `Quotation_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT = 'Báo giá PDF ký số RSA-2048 & mã xác thực QR';

-- 8. Bảng Order: Lưu Đơn đặt hàng của khách (địa chỉ, trạng thái, trả góp, nguồn UTM)
CREATE TABLE `Order` (
    `id` VARCHAR(191) NOT NULL,
    `orderCode` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `buildId` VARCHAR(191) NULL,
    `customerName` VARCHAR(191) NOT NULL,
    `customerPhone` VARCHAR(191) NOT NULL,
    `customerEmail` VARCHAR(191) NULL,
    `shippingAddress` TEXT NOT NULL,
    `status` ENUM('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `paymentMethod` ENUM('VNPAY', 'COD', 'INSTALLMENT') NOT NULL DEFAULT 'VNPAY',
    `installmentMonths` INTEGER NULL,
    `totalAmount` DECIMAL(14, 2) NOT NULL,
    `utmSource` VARCHAR(191) NULL,
    `utmCampaign` VARCHAR(191) NULL,
    `note` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Order_orderCode_key`(`orderCode`),
    INDEX `Order_userId_idx`(`userId`),
    INDEX `Order_status_idx`(`status`),
    INDEX `Order_utmSource_idx`(`utmSource`),
    INDEX `Order_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`),
    CONSTRAINT `Order_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT `Order_buildId_fkey` FOREIGN KEY (`buildId`) REFERENCES `PcBuild`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT = 'Đơn đặt hàng (trạng thái, thanh toán, nguồn UTM)';

-- 9. Bảng OrderItem: Lưu Chi tiết từng sản phẩm mua trong đơn (dùng tính biên lợi nhuận & mua kèm)
CREATE TABLE `OrderItem` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,
    `unitPrice` DECIMAL(14, 2) NOT NULL,
    `unitCost` DECIMAL(14, 2) NOT NULL,

    INDEX `OrderItem_orderId_idx`(`orderId`),
    INDEX `OrderItem_productId_idx`(`productId`),
    PRIMARY KEY (`id`),
    CONSTRAINT `OrderItem_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `OrderItem_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT = 'Chi tiết sản phẩm trong đơn hàng (giá bán & giá vốn)';

-- 10. Bảng Payment: Lưu Giao dịch thanh toán VNPay / COD / Trả góp và xác thực Checksum
CREATE TABLE `Payment` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `txnRef` VARCHAR(191) NOT NULL,
    `vnpTransactionNo` VARCHAR(191) NULL,
    `amount` DECIMAL(14, 2) NOT NULL,
    `bankCode` VARCHAR(191) NULL,
    `responseCode` VARCHAR(191) NULL,
    `status` ENUM('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
    `checksumValid` BOOLEAN NOT NULL DEFAULT false,
    `rawPayload` JSON NULL,
    `paidAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Payment_txnRef_key`(`txnRef`),
    INDEX `Payment_orderId_idx`(`orderId`),
    INDEX `Payment_status_idx`(`status`),
    PRIMARY KEY (`id`),
    CONSTRAINT `Payment_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT = 'Giao dịch thanh toán VNPay / COD / Trả góp';

-- 11. Bảng EventLog: Lưu Nhật ký hành vi người dùng (đo phễu Build PC & hiệu quả kênh UTM)
CREATE TABLE `EventLog` (
    `id` VARCHAR(191) NOT NULL,
    `sessionId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `eventName` VARCHAR(191) NOT NULL,
    `pagePath` VARCHAR(500) NULL,
    `productId` VARCHAR(191) NULL,
    `utmSource` VARCHAR(191) NULL,
    `utmCampaign` VARCHAR(191) NULL,
    `deviceType` VARCHAR(191) NULL,
    `metadata` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `EventLog_sessionId_idx`(`sessionId`),
    INDEX `EventLog_eventName_createdAt_idx`(`eventName`, `createdAt`),
    INDEX `EventLog_utmSource_idx`(`utmSource`),
    PRIMARY KEY (`id`),
    CONSTRAINT `EventLog_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT = 'Nhật ký hành vi người dùng & phễu chuyển đổi';

-- 12. Bảng SecurityLog: Lưu Nhật ký cảnh báo an toàn & bảo mật hệ thống
CREATE TABLE `SecurityLog` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `eventType` VARCHAR(191) NOT NULL,
    `severity` ENUM('INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL DEFAULT 'INFO',
    `ipAddress` VARCHAR(191) NULL,
    `userAgent` TEXT NULL,
    `details` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `SecurityLog_eventType_createdAt_idx`(`eventType`, `createdAt`),
    INDEX `SecurityLog_severity_idx`(`severity`),
    PRIMARY KEY (`id`),
    CONSTRAINT `SecurityLog_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT = 'Nhật ký cảnh báo bảo mật (Login, RBAC, VNPay Checksum)';

-- =============================================================================
-- SQL VIEWS GIÚP TRUY VẤN NHANH TRONG MYSQL WORKBENCH (KHÔNG CẦN TỰ VIẾT JOIN)
-- =============================================================================

-- View 1: Danh sách sản phẩm kèm tên danh mục & thông số kỹ thuật đầy đủ
CREATE OR REPLACE VIEW `v_products` AS
SELECT
    p.`sku`,
    c.`code` AS `category`,
    p.`name`,
    p.`brand`,
    p.`costPrice`,
    p.`salePrice`,
    (p.`salePrice` - p.`costPrice`) AS `unitProfit`,
    p.`stockQty`,
    p.`ratingAvg`,
    s.`socket`,
    s.`ramType`,
    s.`ramSlots`,
    s.`maxRamGb`,
    s.`ramCapacityGb`,
    s.`tdpWatt`,
    s.`psuWattage`,
    s.`formFactor`,
    s.`vgaLengthMm`,
    s.`caseMaxVgaMm`
FROM `Product` p
JOIN `Category` c ON p.`categoryId` = c.`id`
LEFT JOIN `ProductSpec` s ON p.`id` = s.`productId`;

-- View 2: Danh sách đơn hàng kèm trạng thái giao dịch thanh toán VNPay/COD
CREATE OR REPLACE VIEW `v_orders` AS
SELECT
    o.`orderCode`,
    o.`customerName`,
    o.`customerEmail`,
    o.`status` AS `orderStatus`,
    o.`paymentMethod`,
    o.`installmentMonths`,
    o.`totalAmount`,
    o.`utmSource`,
    o.`utmCampaign`,
    pay.`status` AS `paymentStatus`,
    pay.`bankCode`,
    pay.`checksumValid`,
    o.`createdAt`
FROM `Order` o
LEFT JOIN `Payment` pay ON o.`id` = pay.`orderId`;

-- View 3: Thống kê doanh thu, giá vốn & lợi nhuận gộp theo từng danh mục linh kiện
CREATE OR REPLACE VIEW `v_category_revenue` AS
SELECT
    c.`code` AS `category`,
    COUNT(DISTINCT oi.`orderId`) AS `orderCount`,
    SUM(oi.`quantity`) AS `unitsSold`,
    SUM(oi.`unitPrice` * oi.`quantity`) AS `revenue`,
    SUM(oi.`unitCost` * oi.`quantity`) AS `cost`,
    SUM((oi.`unitPrice` - oi.`unitCost`) * oi.`quantity`) AS `grossProfit`
FROM `OrderItem` oi
JOIN `Order` o ON oi.`orderId` = o.`id`
JOIN `Product` p ON oi.`productId` = p.`id`
JOIN `Category` c ON p.`categoryId` = c.`id`
WHERE o.`status` <> 'CANCELLED'
GROUP BY c.`code`;

-- View 4: Tổng hợp phễu chuyển đổi sự kiện (EventLog)
CREATE OR REPLACE VIEW `v_funnel_summary` AS
SELECT
    `eventName`,
    COUNT(*) AS `eventCount`,
    COUNT(DISTINCT `sessionId`) AS `uniqueSessions`
FROM `EventLog`
GROUP BY `eventName`;

SET FOREIGN_KEY_CHECKS = 1;
