-- =============================================================================
-- TechForge PC (Nhóm 08 - Đề tài A-3) - Full MySQL 8.0 Database Dump
-- Import trong MySQL Workbench / phpMyAdmin / DBeaver hoặc chạy:
--   mysql -u root -p < database/techforge_pc.sql
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `techforge_pc` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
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

-- CreateTable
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
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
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
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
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
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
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
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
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
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PcBuildItem` (
    `id` VARCHAR(191) NOT NULL,
    `buildId` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `slotRole` ENUM('CPU', 'MAINBOARD', 'RAM', 'VGA', 'SSD', 'PSU', 'CASE', 'COOLER') NOT NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PcBuildItem_buildId_idx`(`buildId`),
    UNIQUE INDEX `PcBuildItem_buildId_productId_key`(`buildId`, `productId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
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
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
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
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OrderItem` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,
    `unitPrice` DECIMAL(14, 2) NOT NULL,
    `unitCost` DECIMAL(14, 2) NOT NULL,

    INDEX `OrderItem_orderId_idx`(`orderId`),
    INDEX `OrderItem_productId_idx`(`productId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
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
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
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
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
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
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Product` ADD CONSTRAINT `Product_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `Category`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductSpec` ADD CONSTRAINT `ProductSpec_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PcBuild` ADD CONSTRAINT `PcBuild_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PcBuildItem` ADD CONSTRAINT `PcBuildItem_buildId_fkey` FOREIGN KEY (`buildId`) REFERENCES `PcBuild`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PcBuildItem` ADD CONSTRAINT `PcBuildItem_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Quotation` ADD CONSTRAINT `Quotation_buildId_fkey` FOREIGN KEY (`buildId`) REFERENCES `PcBuild`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Quotation` ADD CONSTRAINT `Quotation_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_buildId_fkey` FOREIGN KEY (`buildId`) REFERENCES `PcBuild`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderItem` ADD CONSTRAINT `OrderItem_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderItem` ADD CONSTRAINT `OrderItem_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EventLog` ADD CONSTRAINT `EventLog_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SecurityLog` ADD CONSTRAINT `SecurityLog_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Table `User`: 10 rows
INSERT INTO `User` (`id`, `email`, `passwordHash`, `fullName`, `phone`, `role`, `isActive`, `createdAt`, `updatedAt`) VALUES
  ('cmxsy3kqy0000a0vdc7prl4kt', 'admin@techforge.vn', '$2b$10$lNAHLwX4M1E9uuPh/cewnen2L/WyWuE9weBx6Xx0jUrXA1FKybZcG', 'Lê Anh Duy (Admin)', '0901000001', 'ADMIN', 1, '2026-12-18 05:09:13.930', '2026-12-18 05:09:13.930'),
  ('cmxsy3kqz0001a0vdpg1wq5ag', 'staff@techforge.vn', '$2b$10$lNAHLwX4M1E9uuPh/cewnen2L/WyWuE9weBx6Xx0jUrXA1FKybZcG', 'Nguyễn Minh Tuấn (Staff)', '0901000002', 'STAFF', 1, '2026-12-18 05:09:13.930', '2026-12-18 05:09:13.930'),
  ('cmxsy3kqz0002a0vdakdkilf0', 'customer@techforge.vn', '$2b$10$lNAHLwX4M1E9uuPh/cewnen2L/WyWuE9weBx6Xx0jUrXA1FKybZcG', 'Trần Quốc Bảo (Customer)', '0901000003', 'CUSTOMER', 1, '2026-12-18 05:09:13.930', '2026-12-18 05:09:13.930'),
  ('cmxsy3kqz0003a0vdanmxjdn0', 'khachhang01@techforge.vn', '$2b$10$lNAHLwX4M1E9uuPh/cewnen2L/WyWuE9weBx6Xx0jUrXA1FKybZcG', 'Vũ Đức Duy', '0979127810', 'CUSTOMER', 1, '2026-12-18 05:09:13.930', '2026-12-18 05:09:13.930'),
  ('cmxsy3kqz0004a0vdcxo46yqn', 'khachhang02@techforge.vn', '$2b$10$lNAHLwX4M1E9uuPh/cewnen2L/WyWuE9weBx6Xx0jUrXA1FKybZcG', 'Hoàng Minh Nhi', '0951632221', 'CUSTOMER', 1, '2026-12-18 05:09:13.930', '2026-12-18 05:09:13.930'),
  ('cmxsy3kqz0005a0vdyefwl3zo', 'khachhang03@techforge.vn', '$2b$10$lNAHLwX4M1E9uuPh/cewnen2L/WyWuE9weBx6Xx0jUrXA1FKybZcG', 'Hoàng Gia Quân', '0992811111', 'CUSTOMER', 1, '2026-12-18 05:09:13.930', '2026-12-18 05:09:13.930'),
  ('cmxsy3kqz0006a0vdlbudnbjm', 'khachhang04@techforge.vn', '$2b$10$lNAHLwX4M1E9uuPh/cewnen2L/WyWuE9weBx6Xx0jUrXA1FKybZcG', 'Bùi Gia Phúc', '0980931150', 'CUSTOMER', 1, '2026-12-18 05:09:13.930', '2026-12-18 05:09:13.930'),
  ('cmxsy3kqz0007a0vdj6lq64nr', 'khachhang05@techforge.vn', '$2b$10$lNAHLwX4M1E9uuPh/cewnen2L/WyWuE9weBx6Xx0jUrXA1FKybZcG', 'Bùi Phương Khoa', '0974692503', 'CUSTOMER', 1, '2026-12-18 05:09:13.930', '2026-12-18 05:09:13.930'),
  ('cmxsy3kqz0008a0vduiubhvfk', 'khachhang06@techforge.vn', '$2b$10$lNAHLwX4M1E9uuPh/cewnen2L/WyWuE9weBx6Xx0jUrXA1FKybZcG', 'Hoàng Thảo Nhi', '0954963897', 'CUSTOMER', 1, '2026-12-18 05:09:13.930', '2026-12-18 05:09:13.930'),
  ('cmxsy3kqz0009a0vdjzn0mkne', 'khachhang07@techforge.vn', '$2b$10$lNAHLwX4M1E9uuPh/cewnen2L/WyWuE9weBx6Xx0jUrXA1FKybZcG', 'Bùi Minh Quân', '0963142638', 'CUSTOMER', 1, '2026-12-18 05:09:13.930', '2026-12-18 05:09:13.930');

-- Table `Category`: 8 rows
INSERT INTO `Category` (`id`, `code`, `name`, `slug`, `description`, `sortOrder`, `createdAt`, `updatedAt`) VALUES
  ('cmxsy3krx0017a0vdpcs21ojk', 'CPU', 'Vi xử lý (CPU)', 'cpu', 'Bộ vi xử lý Intel & AMD hiệu năng cao', 1, '2026-12-18 05:09:13.965', '2026-12-18 05:09:13.965'),
  ('cmxsy3ks00018a0vdqymgvlaj', 'MAINBOARD', 'Bo mạch chủ (Mainboard)', 'mainboard', 'Mainboard chipset Intel & AMD chuẩn ATX/mATX/ITX', 2, '2026-12-18 05:09:13.968', '2026-12-18 05:09:13.968'),
  ('cmxsy3ks20019a0vd6n11yiuu', 'RAM', 'Bộ nhớ trong (RAM)', 'ram', 'RAM DDR4 & DDR5 tốc độ cao', 3, '2026-12-18 05:09:13.970', '2026-12-18 05:09:13.970'),
  ('cmxsy3ks5001aa0vd3vxbemim', 'VGA', 'Card màn hình (VGA)', 'vga', 'GPU NVIDIA GeForce RTX & AMD Radeon RX', 4, '2026-12-18 05:09:13.973', '2026-12-18 05:09:13.973'),
  ('cmxsy3ks7001ba0vdnktf04uo', 'SSD', 'Ổ cứng SSD NVMe', 'ssd', 'SSD PCIe Gen3/Gen4/Gen5 tốc độ cao', 5, '2026-12-18 05:09:13.975', '2026-12-18 05:09:13.975'),
  ('cmxsy3ksa001ca0vderwovzg7', 'PSU', 'Nguồn máy tính (PSU)', 'psu', 'Bộ nguồn chuẩn 80 Plus Bronze/Gold/Platinum', 6, '2026-12-18 05:09:13.978', '2026-12-18 05:09:13.978'),
  ('cmxsy3ksc001da0vd1ar5zes6', 'CASE', 'Vỏ máy tính (Case)', 'case', 'Thùng máy tính thoáng khí & kính cường lực', 7, '2026-12-18 05:09:13.980', '2026-12-18 05:09:13.980'),
  ('cmxsy3ksf001ea0vd9tabe8iv', 'COOLER', 'Tản nhiệt (Cooler)', 'cooler', 'Tản nhiệt khí tháp đôi & Tản nhiệt nước AIO', 8, '2026-12-18 05:09:13.983', '2026-12-18 05:09:13.983');

-- Table `Product`: 64 rows
INSERT INTO `Product` (`id`, `sku`, `name`, `slug`, `brand`, `description`, `imageUrl`, `costPrice`, `salePrice`, `stockQty`, `ratingAvg`, `reviewCount`, `isActive`, `categoryId`, `createdAt`, `updatedAt`) VALUES
  ('cmxsy3kvc001va0vd6goyffk9', 'MB-ASUS-H610M-D4', 'ASUS PRIME H610M-K D4 (LGA1700 / DDR4)', 'asus-prime-h610m-k-d4', 'ASUS', 'Bo mạch chủ H610 tiết kiệm cho cấu hình văn phòng và i3/i5.', '/images/products/mainboard.jpg', '1650000.00', '1990000.00', 42, 4.6, 64, 1, 'cmxsy3ks00018a0vdqymgvlaj', '2026-12-18 05:09:14.088', '2026-12-18 05:38:11.742'),
  ('cmxsy3kvm001xa0vdskusct2k', 'MB-MSI-B760M-P-D4', 'MSI PRO B760M-P DDR4 (LGA1700 / 4 Khe RAM)', 'msi-pro-b760m-p-ddr4', 'MSI', 'Mainboard B760M DDR4 phổ biến nhất ghép cặp Core i5-13400F.', '/images/products/mainboard.jpg', '2430000.00', '2890000.00', 48, 4.8, 148, 1, 'cmxsy3ks00018a0vdqymgvlaj', '2026-12-18 05:09:14.098', '2026-12-18 05:38:11.742'),
  ('cmxsy3kvv001za0vd181ag91u', 'MB-ASUS-B760M-D4', 'ASUS TUF GAMING B760M-PLUS WIFI D4', 'asus-tuf-gaming-b760m-plus-wifi-d4', 'ASUS', 'Mainboard TUF chuẩn quân đội tích hợp WiFi 6 cho LGA1700.', '/images/products/mainboard.jpg', '3560000.00', '4190000.00', 30, 4.8, 109, 1, 'cmxsy3ks00018a0vdqymgvlaj', '2026-12-18 05:09:14.107', '2026-12-18 05:38:11.742'),
  ('cmxsy3kw80021a0vdrp0ltvbt', 'MB-GIG-B760M-D5', 'GIGABYTE B760M AORUS ELITE AX DDR5', 'gigabyte-b760m-aorus-elite-ax-ddr5', 'GIGABYTE', 'Mainboard B760M hỗ trợ DDR5 tốc độ cao và VRM 12+1+1 pha.', '/images/products/mainboard.jpg', '3900000.00', '4590000.00', 25, 4.8, 77, 1, 'cmxsy3ks00018a0vdqymgvlaj', '2026-12-18 05:09:14.120', '2026-12-18 05:38:11.742'),
  ('cmxsy3kwi0023a0vdvkf2cyz1', 'MB-ASUS-Z790-P-D5', 'ASUS PRIME Z790-P WIFI DDR5 (ATX)', 'asus-prime-z790-p-wifi-ddr5', 'ASUS', 'Bo mạch chủ Z790 ATX cho CPU Intel dòng K và RAM DDR5.', '/images/products/mainboard.jpg', '5580000.00', '6490000.00', 18, 4.8, 52, 1, 'cmxsy3ks00018a0vdqymgvlaj', '2026-12-18 05:09:14.130', '2026-12-18 05:38:11.742'),
  ('cmxsy3kwq0025a0vdrj33ihiy', 'MB-MSI-Z890-PRO', 'MSI PRO Z890-P WIFI (LGA1851 / DDR5)', 'msi-pro-z890-p-wifi-lga1851', 'MSI', 'Mainboard chipset Z890 hỗ trợ Intel Core Ultra thế hệ mới.', '/images/products/mainboard.jpg', '6200000.00', '7290000.00', 12, 4.7, 24, 1, 'cmxsy3ks00018a0vdqymgvlaj', '2026-12-18 05:09:14.138', '2026-12-18 05:38:11.742'),
  ('cmxsy3kwz0027a0vdb9msbga3', 'MB-ASROCK-A620M', 'ASRock A620M-HDV/M.2+ (AM5 / DDR5)', 'asrock-a620m-hdv-m2-plus', 'ASRock', 'Bo mạch chủ AM5 DDR5 giá tối ưu cho Ryzen 5 7600.', '/images/products/mainboard.jpg', '2120000.00', '2590000.00', 30, 4.6, 41, 1, 'cmxsy3ks00018a0vdqymgvlaj', '2026-12-18 05:09:14.147', '2026-12-18 05:38:11.742'),
  ('cmxsy3kx90029a0vdzakx692y', 'MB-MSI-B650-TOMAHAWK', 'MSI MAG B650 TOMAHAWK WIFI (AM5 / DDR5 / ATX)', 'msi-mag-b650-tomahawk-wifi', 'MSI', 'Mainboard AM5 quốc dân với dàn VRM mát mẻ và 3 khe M.2.', '/images/products/mainboard.jpg', '4840000.00', '5690000.00', 26, 4.9, 134, 1, 'cmxsy3ks00018a0vdqymgvlaj', '2026-12-18 05:09:14.157', '2026-12-18 05:38:11.742'),
  ('cmxsy3kxh002ba0vdd7ciqqwj', 'RAM-KIN-8G-D4', 'Kingston Fury Beast 8GB (1x8GB) DDR4 3200MHz', 'kingston-fury-beast-8gb-ddr4-3200', 'Kingston', 'RAM DDR4 8GB cho máy văn phòng hoặc nâng cấp kênh đôi.', '/images/products/ram.jpg', '430000.00', '550000.00', 75, 4.7, 92, 1, 'cmxsy3ks20019a0vd6n11yiuu', '2026-12-18 05:09:14.165', '2026-12-18 05:38:11.744'),
  ('cmxsy3kxr002da0vdfc0rvqxb', 'RAM-COR-16G-D4', 'Corsair Vengeance LPX 16GB (1x16GB) DDR4 3200MHz', 'corsair-vengeance-lpx-16gb-ddr4-3200', 'Corsair', 'RAM DDR4 16GB ổn định, tản nhiệt nhôm low-profile.', '/images/products/ram.jpg', '790000.00', '990000.00', 80, 4.8, 185, 1, 'cmxsy3ks20019a0vd6n11yiuu', '2026-12-18 05:09:14.175', '2026-12-18 05:38:11.744'),
  ('cmxsy3ky0002fa0vdl1z0a8id', 'RAM-GSK-16G-2X8-D4', 'G.SKILL Ripjaws V 16GB (2x8GB) DDR4 3200MHz', 'gskill-ripjaws-v-16gb-2x8-ddr4', 'G.SKILL', 'Kit RAM Dual Channel 16GB DDR4 tối ưu hiệu năng Gaming.', '/images/products/ram.jpg', '870000.00', '1090000.00', 55, 4.8, 118, 1, 'cmxsy3ks20019a0vd6n11yiuu', '2026-12-18 05:09:14.184', '2026-12-18 05:38:11.744'),
  ('cmxsy3ky9002ha0vdggqajrjo', 'RAM-COR-32G-2X16-D4', 'Corsair Vengeance RGB RS 32GB (2x16GB) DDR4 3600MHz', 'corsair-vengeance-rgb-32gb-2x16-ddr4', 'Corsair', 'Kit RAM DDR4 32GB LED RGB đồng bộ cho đồ họa và gaming.', '/images/products/ram.jpg', '1770000.00', '2190000.00', 36, 4.8, 68, 1, 'cmxsy3ks20019a0vd6n11yiuu', '2026-12-18 05:09:14.193', '2026-12-18 05:38:11.744'),
  ('cmxsy3kyi002ja0vdyoz9tii9', 'RAM-KIN-16G-D5', 'Kingston Fury Beast 16GB (1x16GB) DDR5 5600MHz', 'kingston-fury-beast-16gb-ddr5-5600', 'Kingston', 'Thanh RAM DDR5 16GB khởi điểm cho hệ thống AM5/LGA1700.', '/images/products/ram.jpg', '1220000.00', '1490000.00', 48, 4.7, 54, 1, 'cmxsy3ks20019a0vd6n11yiuu', '2026-12-18 05:09:14.202', '2026-12-18 05:38:11.744'),
  ('cmxsy3kyq002la0vdvg515pbo', 'RAM-GSK-32G-D5', 'G.SKILL Trident Z5 Neo RGB 32GB (2x16GB) DDR5 6000MHz', 'gskill-trident-z5-neo-32gb-ddr5-6000', 'G.SKILL', 'Kit RAM DDR5 6000MHz CL30 tối ưu AMD EXPO & Intel XMP.', '/images/products/ram.jpg', '2810000.00', '3390000.00', 44, 4.9, 163, 1, 'cmxsy3ks20019a0vd6n11yiuu', '2026-12-18 05:09:14.210', '2026-12-18 05:38:11.744'),
  ('cmxsy3kz0002na0vdexmjqvjr', 'RAM-COR-48G-D5', 'Corsair Dominator Titanium 48GB (2x24GB) DDR5 6400MHz', 'corsair-dominator-48gb-ddr5-6400', 'Corsair', 'Kit RAM dung lượng cao 48GB thế hệ mới cho dựng phim 4K.', '/images/products/ram.jpg', '4610000.00', '5490000.00', 16, 4.9, 28, 1, 'cmxsy3ks20019a0vd6n11yiuu', '2026-12-18 05:09:14.220', '2026-12-18 05:38:11.744'),
  ('cmxsy3kzf002ra0vd6ilp4y6a', 'VGA-SAP-RX6600', 'Sapphire Pulse AMD Radeon RX 6600 8GB GDDR6', 'sapphire-pulse-rx-6600-8gb', 'Sapphire', 'Card đồ họa 1080p tiết kiệm điện, hiệu năng trên giá tốt.', '/images/products/vga.jpg', '4660000.00', '5290000.00', 30, 4.7, 79, 1, 'cmxsy3ks5001aa0vd3vxbemim', '2026-12-18 05:09:14.235', '2026-12-18 05:38:11.745'),
  ('cmxsy3l1d0037a0vds688fcse', 'SSD-KIN-NV2-500G', 'Kingston NV2 500GB M.2 2280 NVMe PCIe Gen4', 'kingston-nv2-500gb-nvme', 'Kingston', 'SSD NVMe 500GB giá tốt khởi động Windows nhanh.', '/images/products/ssd.jpg', '800000.00', '990000.00', 70, 4.6, 154, 1, 'cmxsy3ks7001ba0vdnktf04uo', '2026-12-18 05:09:14.305', '2026-12-18 05:38:11.747'),
  ('cmxsy3l1l0039a0vd2zqjdvy8', 'SSD-WD-SN580-500G', 'WD Blue SN580 500GB NVMe M.2 PCIe Gen4', 'wd-blue-sn580-500gb-nvme', 'Western Digital', 'Ổ cứng SSD độ bền cao cho học tập và văn phòng.', '/images/products/ssd.jpg', '980000.00', '1190000.00', 58, 4.7, 88, 1, 'cmxsy3ks7001ba0vdnktf04uo', '2026-12-18 05:09:14.313', '2026-12-18 05:38:11.747'),
  ('cmxsy3l1t003ba0vdy9q4wwj0', 'SSD-CRU-P3P-1TB', 'Crucial P3 Plus 1TB M.2 NVMe PCIe Gen4', 'crucial-p3-plus-1tb-nvme', 'Crucial', 'SSD 1TB tốc độ 5000MB/s lưu trữ thoải mái thư viện game.', '/images/products/ssd.jpg', '1470000.00', '1790000.00', 46, 4.7, 97, 1, 'cmxsy3ks7001ba0vdnktf04uo', '2026-12-18 05:09:14.321', '2026-12-18 05:38:11.747'),
  ('cmxsy3l21003da0vdhl3r1rt7', 'SSD-KIN-KC3000-1TB', 'Kingston KC3000 1TB M.2 NVMe PCIe Gen4 (7000MB/s)', 'kingston-kc3000-1tb-nvme', 'Kingston', 'SSD PCIe 4.0 có DRAM Cache hiệu năng cao.', '/images/products/ssd.jpg', '1980000.00', '2390000.00', 38, 4.9, 142, 1, 'cmxsy3ks7001ba0vdnktf04uo', '2026-12-18 05:09:14.329', '2026-12-18 05:38:11.747'),
  ('cmxsy3l29003fa0vd3l5d44bv', 'SSD-WD-SN850X-1TB', 'WD Black SN850X 1TB M.2 NVMe PCIe Gen4', 'wd-black-sn850x-1tb-nvme', 'Western Digital', 'SSD chuyên dụng cho Gaming tốc độ đọc 7300 MB/s.', '/images/products/ssd.jpg', '2180000.00', '2590000.00', 30, 4.9, 110, 1, 'cmxsy3ks7001ba0vdnktf04uo', '2026-12-18 05:09:14.337', '2026-12-18 05:38:11.747'),
  ('cmxsy3l2h003ha0vd3iljf02f', 'SSD-SAM-990P-1TB', 'Samsung 990 PRO 1TB NVMe M.2 PCIe Gen4 x4', 'samsung-990-pro-1tb-nvme-gen4', 'Samsung', 'SSD đầu bảng Samsung tốc độ đọc 7450 MB/s.', '/images/products/ssd.jpg', '2340000.00', '2790000.00', 42, 4.9, 175, 1, 'cmxsy3ks7001ba0vdnktf04uo', '2026-12-18 05:09:14.345', '2026-12-18 05:38:11.747'),
  ('cmxsy3l2p003ja0vdx3kck3dz', 'SSD-SAM-990P-2TB', 'Samsung 990 PRO 2TB NVMe M.2 PCIe Gen4 x4', 'samsung-990-pro-2tb-nvme-gen4', 'Samsung', 'SSD 2TB hiệu năng cao cho Workstation dựng phim và AI dataset.', '/images/products/ssd.jpg', '4160000.00', '4890000.00', 20, 4.9, 63, 1, 'cmxsy3ks7001ba0vdnktf04uo', '2026-12-18 05:09:14.353', '2026-12-18 05:38:11.747'),
  ('cmxsy3l2x003la0vdl1spfov0', 'SSD-CRU-T700-2TB', 'Crucial T700 2TB PCIe Gen5 NVMe M.2 (12400MB/s)', 'crucial-t700-2tb-pcie-gen5', 'Crucial', 'SSD PCIe Gen5 siêu tốc 12.4GB/s dành cho hệ thống cao cấp.', '/images/products/ssd.jpg', '5940000.00', '6990000.00', 10, 4.8, 19, 1, 'cmxsy3ks7001ba0vdnktf04uo', '2026-12-18 05:09:14.361', '2026-12-18 05:38:11.747'),
  ('cmxsy3l35003na0vdupgwvaw5', 'PSU-DEEP-PK550D', 'DeepCool PK550D 550W 80 Plus Bronze', 'deepcool-pk550d-550w-bronze', 'DeepCool', 'Nguồn 550W DC-to-DC ổn định cho cấu hình văn phòng/gaming nhẹ.', '/images/products/psu.jpg', '800000.00', '1090000.00', 40, 4.7, 65, 1, 'cmxsy3ksa001ca0vderwovzg7', '2026-12-18 05:09:14.369', '2026-12-18 05:38:11.749'),
  ('cmxsy3l3b003pa0vdaerl1dsr', 'PSU-MSI-A650BN', 'MSI MAG A650BN 650W 80 Plus Bronze', 'msi-mag-a650bn-650w-bronze', 'MSI', 'Nguồn 650W bán chạy nhất cho combo RTX 4060.', '/images/products/psu.jpg', '1030000.00', '1390000.00', 60, 4.8, 203, 1, 'cmxsy3ksa001ca0vderwovzg7', '2026-12-18 05:09:14.375', '2026-12-18 05:38:11.749'),
  ('cmxsy3l3k003ra0vdoazc37uh', 'PSU-COR-CX650', 'Corsair CX650 650W 80 Plus Bronze', 'corsair-cx650-650w-bronze', 'Corsair', 'Nguồn Corsair bảo hành 5 năm, độ ồn thấp.', '/images/products/psu.jpg', '1190000.00', '1590000.00', 35, 4.8, 114, 1, 'cmxsy3ksa001ca0vderwovzg7', '2026-12-18 05:09:14.384', '2026-12-18 05:38:11.749'),
  ('cmxsy3l3u003ta0vdmds551xm', 'PSU-COOL-MWE750', 'Cooler Master MWE 750 Bronze V2 750W', 'cooler-master-mwe-750-bronze-v2', 'Cooler Master', 'Nguồn 750W công suất thực cho cấu hình RTX 4060 Ti / RX 7600.', '/images/products/psu.jpg', '1420000.00', '1890000.00', 32, 4.7, 81, 1, 'cmxsy3ksa001ca0vderwovzg7', '2026-12-18 05:09:14.394', '2026-12-18 05:38:11.749'),
  ('cmxsy3l41003va0vdypv49bdi', 'PSU-MSI-A750GL', 'MSI MAG A750GL PCIE5 750W 80 Plus Gold Full Modular', 'msi-mag-a750gl-pcie5-750w-gold', 'MSI', 'Nguồn 750W ATX 3.0 sẵn đầu 12VHPWR cho RTX 4070 SUPER.', '/images/products/psu.jpg', '2040000.00', '2690000.00', 34, 4.9, 129, 1, 'cmxsy3ksa001ca0vderwovzg7', '2026-12-18 05:09:14.402', '2026-12-18 05:38:11.749'),
  ('cmxsy3l4a003xa0vdlf34zd9r', 'PSU-COR-RM850E', 'Corsair RM850e 850W 80 Plus Gold ATX 3.0 Full Modular', 'corsair-rm850e-850w-gold-atx3', 'Corsair', 'Nguồn 850W tụ Nhật, quạt Zero RPM cho RTX 4070 TiS / 4080S.', '/images/products/psu.jpg', '2610000.00', '3390000.00', 26, 4.9, 98, 1, 'cmxsy3ksa001ca0vderwovzg7', '2026-12-18 05:09:14.410', '2026-12-18 05:38:11.749'),
  ('cmxsy3l4h003za0vd8e9oxj3x', 'PSU-ASUS-TUF1000G', 'ASUS TUF Gaming 1000W 80 Plus Gold ATX 3.0', 'asus-tuf-gaming-1000w-gold-atx3', 'ASUS', 'Nguồn 1000W bo mạch phủ chống ẩm chuẩn quân đội.', '/images/products/psu.jpg', '3500000.00', '4490000.00', 14, 4.9, 37, 1, 'cmxsy3ksa001ca0vderwovzg7', '2026-12-18 05:09:14.417', '2026-12-18 05:38:11.749'),
  ('cmxsy3l4w0043a0vd4rmi4vik', 'CASE-XIG-NYX', 'Xigmatek NYX 3F Micro-ATX (Kèm 3 Fan RGB)', 'xigmatek-nyx-3f-matx', 'Xigmatek', 'Vỏ case mATX gọn gàng giá tốt kèm sẵn 3 quạt.', '/images/products/case.jpg', '550000.00', '790000.00', 45, 4.5, 72, 1, 'cmxsy3ksc001da0vd1ar5zes6', '2026-12-18 05:09:14.432', '2026-12-18 05:38:11.750'),
  ('cmxsy3l540045a0vdiafzxfgz', 'CASE-DEEP-CH370', 'DeepCool CH370 Micro-ATX (Hỗ trợ Radiator 360mm)', 'deepcool-ch370-matx-black', 'DeepCool', 'Case mATX tối giản kèm giá đỡ VGA và mặt lưới từ tính.', '/images/products/case.jpg', '860000.00', '1190000.00', 32, 4.7, 58, 1, 'cmxsy3ksc001da0vd1ar5zes6', '2026-12-18 05:09:14.440', '2026-12-18 05:38:11.750'),
  ('cmxsy3kt4001fa0vd9ee52u05', 'CPU-INT-12100F', 'Intel Core i3-12100F (4 Nhân / 8 Luồng, Turbo 4.3GHz)', 'intel-core-i3-12100f', 'Intel', 'CPU quốc dân phân khúc phổ thông cho văn phòng và gaming eSports.', '/images/products/cpu.jpg', '1990000.00', '2290000.00', 45, 4.7, 84, 1, 'cmxsy3krx0017a0vdpcs21ojk', '2026-12-18 05:09:14.008', '2026-12-18 05:38:11.736'),
  ('cmxsy3kth001ha0vdtb6titii', 'CPU-INT-13400F', 'Intel Core i5-13400F (10 Nhân / 16 Luồng, Turbo 4.6GHz)', 'intel-core-i5-13400f', 'Intel', 'CPU tầm trung bán chạy nhất cho cấu hình Gaming 1080p/2K.', '/images/products/cpu.jpg', '4130000.00', '4690000.00', 52, 4.9, 196, 1, 'cmxsy3krx0017a0vdpcs21ojk', '2026-12-18 05:09:14.021', '2026-12-18 05:38:11.736'),
  ('cmxsy3kts001ja0vddgxjnk9r', 'CPU-INT-14400F', 'Intel Core i5-14400F (10 Nhân / 16 Luồng, Turbo 4.7GHz)', 'intel-core-i5-14400f', 'Intel', 'CPU Intel Gen 14 cân bằng hiệu năng đơn nhân và đa nhân.', '/images/products/cpu.jpg', '4570000.00', '5190000.00', 38, 4.8, 112, 1, 'cmxsy3krx0017a0vdpcs21ojk', '2026-12-18 05:09:14.032', '2026-12-18 05:38:11.736'),
  ('cmxsy3ku1001la0vdlt0y12el', 'CPU-INT-14600K', 'Intel Core i5-14600K (14 Nhân / 20 Luồng, Turbo 5.3GHz)', 'intel-core-i5-14600k', 'Intel', 'CPU dòng K mở khóa hệ số nhân cho Gaming và đồ họa.', '/images/products/cpu.jpg', '7110000.00', '7990000.00', 26, 4.8, 95, 1, 'cmxsy3krx0017a0vdpcs21ojk', '2026-12-18 05:09:14.041', '2026-12-18 05:38:11.736'),
  ('cmxsy3kua001na0vdi58693pu', 'CPU-INT-14700K', 'Intel Core i7-14700K (20 Nhân / 28 Luồng, Turbo 5.6GHz)', 'intel-core-i7-14700k', 'Intel', 'CPU Workstation/Gaming cao cấp với 20 nhân xử lý đa nhiệm.', '/images/products/cpu.jpg', '9800000.00', '10890000.00', 18, 4.9, 73, 1, 'cmxsy3krx0017a0vdpcs21ojk', '2026-12-18 05:09:14.050', '2026-12-18 05:38:11.736'),
  ('cmxsy3kuk001pa0vd3xtj7bn9', 'CPU-INT-U7-265K', 'Intel Core Ultra 7 265K (20 Nhân / 20 Luồng, LGA1851)', 'intel-core-ultra-7-265k', 'Intel', 'CPU Arrow Lake thế hệ mới tích hợp NPU tăng tốc AI.', '/images/products/cpu.jpg', '10230000.00', '11490000.00', 14, 4.7, 31, 1, 'cmxsy3krx0017a0vdpcs21ojk', '2026-12-18 05:09:14.060', '2026-12-18 05:38:11.736'),
  ('cmxsy3kus001ra0vd4y3fixi6', 'CPU-AMD-7600', 'AMD Ryzen 5 7600 (6 Nhân / 12 Luồng, AM5)', 'amd-ryzen-5-7600', 'AMD', 'CPU nền tảng AM5 tối ưu chi phí hiệu năng cùng DDR5.', '/images/products/cpu.jpg', '4390000.00', '4990000.00', 40, 4.8, 141, 1, 'cmxsy3krx0017a0vdpcs21ojk', '2026-12-18 05:09:14.068', '2026-12-18 05:38:11.736'),
  ('cmxsy3kv1001ta0vdhcta9ay0', 'CPU-AMD-7800X3D', 'AMD Ryzen 7 7800X3D (8 Nhân / 16 Luồng, 3D V-Cache)', 'amd-ryzen-7-7800x3d', 'AMD', 'Vua hiệu năng Gaming với 96MB bộ nhớ đệm 3D V-Cache.', '/images/products/cpu.jpg', '9440000.00', '10490000.00', 20, 5, 168, 1, 'cmxsy3krx0017a0vdpcs21ojk', '2026-12-18 05:09:14.077', '2026-12-18 05:38:11.736'),
  ('cmxsy3kz7002pa0vdedzidty5', 'RAM-GSK-64G-D5', 'G.SKILL Trident Z5 RGB 64GB (2x32GB) DDR5 6000MHz', 'gskill-trident-z5-64gb-ddr5-6000', 'G.SKILL', 'Kit RAM Workstation 64GB DDR5 cho AI, máy ảo và render 3D.', '/images/products/ram.jpg', '5300000.00', '6390000.00', 18, 4.9, 44, 1, 'cmxsy3ks20019a0vd6n11yiuu', '2026-12-18 05:09:14.227', '2026-12-18 05:38:11.744'),
  ('cmxsy3kzn002ta0vdp0b7yabv', 'VGA-GIG-RX7600', 'GIGABYTE Radeon RX 7600 GAMING OC 8GB GDDR6', 'gigabyte-rx-7600-gaming-oc-8gb', 'GIGABYTE', 'Card AMD RDNA 3 3 quạt mát mẻ cho Gaming Full HD.', '/images/products/vga.jpg', '6330000.00', '7190000.00', 24, 4.7, 51, 1, 'cmxsy3ks5001aa0vd3vxbemim', '2026-12-18 05:09:14.243', '2026-12-18 05:38:11.745'),
  ('cmxsy3kzw002va0vdzmfxvq27', 'VGA-MSI-3060-12G', 'MSI GeForce RTX 3060 VENTUS 2X 12G OC', 'msi-rtx-3060-ventus-2x-12gb', 'MSI', 'Card 12GB VRAM giá mềm phục vụ tốt đồ họa Stable Diffusion.', '/images/products/vga.jpg', '6670000.00', '7490000.00', 28, 4.8, 112, 1, 'cmxsy3ks5001aa0vd3vxbemim', '2026-12-18 05:09:14.252', '2026-12-18 05:38:11.745'),
  ('cmxsy3l6m004ja0vdi6x1ayez', 'COOL-ID-SE214XT', 'ID-COOLING SE-214-XT ARGB (Tản khí 4 ống đồng)', 'id-cooling-se-214-xt-argb', 'ID-COOLING', 'Tản nhiệt khí quốc dân cho i3/i5 và Ryzen 5.', '/images/products/cooler.jpg', '320000.00', '450000.00', 65, 4.8, 190, 1, 'cmxsy3ksf001ea0vd9tabe8iv', '2026-12-18 05:09:14.494', '2026-12-18 05:38:11.752'),
  ('cmxsy3l6t004la0vdh3e8sflo', 'COOL-DEEP-AG400', 'DeepCool AG400 PLUS (2 Quạt 120mm)', 'deepcool-ag400-plus', 'DeepCool', 'Tản nhiệt khí tháp đơn 2 quạt push-pull mát mẻ.', '/images/products/cooler.jpg', '470000.00', '650000.00', 44, 4.8, 87, 1, 'cmxsy3ksf001ea0vd9tabe8iv', '2026-12-18 05:09:14.501', '2026-12-18 05:38:11.752'),
  ('cmxsy3l70004na0vdfx0yygxv', 'COOL-THM-PA120SE', 'Thermalright Peerless Assassin 120 SE ARGB', 'thermalright-peerless-assassin-120-se-argb', 'Thermalright', 'Tản nhiệt khí tháp đôi 6 ống đồng hiệu năng vượt tầm giá.', '/images/products/cooler.jpg', '650000.00', '890000.00', 58, 4.9, 221, 1, 'cmxsy3ksf001ea0vd9tabe8iv', '2026-12-18 05:09:14.508', '2026-12-18 05:38:11.752'),
  ('cmxsy3l78004pa0vd5rehyfmb', 'COOL-NOC-D15', 'Noctua NH-D15 chromax.black (Tháp đôi Cao cấp)', 'noctua-nh-d15-chromax-black', 'Noctua', 'Huyền thoại tản nhiệt khí siêu êm của Noctua.', '/images/products/cooler.jpg', '2150000.00', '2790000.00', 15, 5, 49, 1, 'cmxsy3ksf001ea0vd9tabe8iv', '2026-12-18 05:09:14.516', '2026-12-18 05:38:11.752'),
  ('cmxsy3l7i004ra0vd142j8lrt', 'COOL-ID-FX240', 'ID-COOLING FROSTFLOW X 240 LITE (AIO 240mm)', 'id-cooling-frostflow-x-240-lite', 'ID-COOLING', 'Tản nhiệt nước AIO 240mm giá dễ tiếp cận.', '/images/products/cooler.jpg', '940000.00', '1290000.00', 30, 4.7, 74, 1, 'cmxsy3ksf001ea0vd9tabe8iv', '2026-12-18 05:09:14.526', '2026-12-18 05:38:11.752'),
  ('cmxsy3l7q004ta0vdg38dcdqw', 'COOL-THM-FN240', 'Thermalright Frozen Notte 240 BLACK ARGB', 'thermalright-frozen-notte-240-argb', 'Thermalright', 'AIO 240mm bơm ngoài êm ái với block gương vô cực.', '/images/products/cooler.jpg', '1250000.00', '1690000.00', 26, 4.8, 68, 1, 'cmxsy3ksf001ea0vd9tabe8iv', '2026-12-18 05:09:14.534', '2026-12-18 05:38:11.752'),
  ('cmxsy3l05002xa0vd429akaed', 'VGA-ASUS-4060-8G', 'ASUS Dual GeForce RTX 4060 OC Edition 8GB GDDR6', 'asus-dual-rtx-4060-oc-8gb', 'ASUS', 'Card RTX 4060 hỗ trợ DLSS 3 và Frame Generation cực mát.', '/images/products/vga.jpg', '7380000.00', '8290000.00', 45, 4.9, 214, 1, 'cmxsy3ks5001aa0vd3vxbemim', '2026-12-18 05:09:14.261', '2026-12-18 05:38:11.745'),
  ('cmxsy3l0e002za0vdtd0dpulp', 'VGA-GIG-4060TI-8G', 'GIGABYTE GeForce RTX 4060 Ti EAGLE OC 8GB', 'gigabyte-rtx-4060-ti-eagle-oc-8gb', 'GIGABYTE', 'VGA chiến mượt mọi tựa game AAA ở thiết lập High/Ultra 1080p-2K.', '/images/products/vga.jpg', '9780000.00', '10990000.00', 22, 4.8, 83, 1, 'cmxsy3ks5001aa0vd3vxbemim', '2026-12-18 05:09:14.270', '2026-12-18 05:38:11.745'),
  ('cmxsy3l0n0031a0vd2xbpd6nw', 'VGA-ASUS-4070S-12G', 'ASUS TUF Gaming GeForce RTX 4070 SUPER 12GB GDDR6X', 'asus-tuf-rtx-4070-super-12gb', 'ASUS', 'Card đồ họa tối ưu 2K 144Hz và dựng hình 3D chuyên nghiệp.', '/images/products/vga.jpg', '15740000.00', '17490000.00', 24, 4.9, 137, 1, 'cmxsy3ks5001aa0vd3vxbemim', '2026-12-18 05:09:14.279', '2026-12-18 05:38:11.745'),
  ('cmxsy3l0w0033a0vd4hhb0ijs', 'VGA-MSI-4070TIS-16G', 'MSI GeForce RTX 4070 Ti SUPER GAMING X SLIM 16GB', 'msi-rtx-4070-ti-super-gaming-x-slim-16gb', 'MSI', 'Card 16GB VRAM GDDR6X hiệu năng mạnh mẽ cho AI & 4K Gaming.', '/images/products/vga.jpg', '22040000.00', '24490000.00', 14, 4.9, 61, 1, 'cmxsy3ks5001aa0vd3vxbemim', '2026-12-18 05:09:14.288', '2026-12-18 05:38:11.745'),
  ('cmxsy3l140035a0vd9sx8d5bz', 'VGA-ASUS-4080S-16G', 'ASUS ROG Strix GeForce RTX 4080 SUPER OC 16GB', 'asus-rog-strix-rtx-4080-super-16gb', 'ASUS', 'Flagship GPU tản nhiệt 3.5 slot dành cho Workstation và 4K Ultra.', '/images/products/vga.jpg', '29690000.00', '32990000.00', 10, 5, 39, 1, 'cmxsy3ks5001aa0vd3vxbemim', '2026-12-18 05:09:14.296', '2026-12-18 05:38:11.745'),
  ('cmxsy3l4p0041a0vdvqer50ur', 'PSU-SEA-PX1000', 'Seasonic VERTEX PX-1000 1000W 80 Plus Platinum ATX 3.0', 'seasonic-vertex-px-1000-platinum', 'Seasonic', 'Nguồn Platinum cao cấp nhất dành cho Workstation chạy tải 24/7.', '/images/products/psu.jpg', '4910000.00', '6290000.00', 9, 5, 21, 1, 'cmxsy3ksa001ca0vderwovzg7', '2026-12-18 05:09:14.425', '2026-12-18 05:38:11.749'),
  ('cmxsy3l5c0047a0vdz475hbi2', 'CASE-MON-AIR100', 'Montech AIR 100 ARGB Micro-ATX (Kèm 4 Fan ARGB)', 'montech-air-100-argb-matx-black', 'Montech', 'Case mATX thoáng khí quốc dân với 4 quạt ARGB đồng bộ.', '/images/products/case.jpg', '930000.00', '1290000.00', 48, 4.8, 165, 1, 'cmxsy3ksc001da0vd1ar5zes6', '2026-12-18 05:09:14.448', '2026-12-18 05:38:11.750'),
  ('cmxsy3l5j0049a0vd0f09a2s5', 'CASE-MON-SKY2', 'Montech SKY TWO ATX Bể Cá (Kèm 4 Fan ARGB)', 'montech-sky-two-atx-black', 'Montech', 'Case bể cá ATX hai mặt kính cường lực hỗ trợ VGA dài 400mm.', '/images/products/case.jpg', '1550000.00', '2090000.00', 26, 4.8, 93, 1, 'cmxsy3ksc001da0vd1ar5zes6', '2026-12-18 05:09:14.455', '2026-12-18 05:38:11.750'),
  ('cmxsy3l5q004ba0vdaw9fbzkv', 'CASE-COR-4000D', 'Corsair 4000D Airflow Mid-Tower ATX (Đen)', 'corsair-4000d-airflow-atx-black', 'Corsair', 'Vỏ case ATX tối ưu luồng gió kinh điển của Corsair.', '/images/products/case.jpg', '1720000.00', '2290000.00', 30, 4.9, 138, 1, 'cmxsy3ksc001da0vd1ar5zes6', '2026-12-18 05:09:14.462', '2026-12-18 05:38:11.750'),
  ('cmxsy3l5y004da0vdqkx3ki84', 'CASE-NZXT-H6FLOW', 'NZXT H6 Flow Dual-Chamber Mid-Tower ATX (Đen)', 'nzxt-h6-flow-atx-black', 'NZXT', 'Case bể cá góc vát hai khoang tối ưu làm mát GPU.', '/images/products/case.jpg', '2240000.00', '2990000.00', 20, 4.9, 84, 1, 'cmxsy3ksc001da0vd1ar5zes6', '2026-12-18 05:09:14.471', '2026-12-18 05:38:11.750'),
  ('cmxsy3l67004fa0vdrndpenrj', 'CASE-LIAN-O11D', 'Lian Li O11 Dynamic EVO ATX (Đen)', 'lian-li-o11-dynamic-evo-atx', 'Lian Li', 'Case hi-end đảo chiều linh hoạt cho dàn PC custom.', '/images/products/case.jpg', '3180000.00', '4190000.00', 14, 5, 67, 1, 'cmxsy3ksc001da0vd1ar5zes6', '2026-12-18 05:09:14.479', '2026-12-18 05:38:11.750'),
  ('cmxsy3l6f004ha0vde9ciyxkk', 'CASE-COOL-NR200P', 'Cooler Master MasterBox NR200P Mini-ITX', 'cooler-master-nr200p-mini-itx', 'Cooler Master', 'Case SFF Mini-ITX siêu nhỏ gọn nhưng vẫn lắp vừa VGA 330mm.', '/images/products/case.jpg', '1600000.00', '2190000.00', 12, 4.8, 33, 1, 'cmxsy3ksc001da0vd1ar5zes6', '2026-12-18 05:09:14.487', '2026-12-18 05:38:11.750'),
  ('cmxsy3l7z004va0vd2svbxmb5', 'COOL-DEEP-LS720', 'DeepCool LS720 360mm ARGB Liquid Cooler', 'deepcool-ls720-360mm-aio', 'DeepCool', 'Tản nhiệt nước AIO 360mm giải nhiệt hoàn hảo cho i7/Ryzen 7.', '/images/products/cooler.jpg', '2200000.00', '2890000.00', 22, 4.9, 95, 1, 'cmxsy3ksf001ea0vd9tabe8iv', '2026-12-18 05:09:14.543', '2026-12-18 05:38:11.752'),
  ('cmxsy3l88004xa0vdpzc58mxl', 'COOL-NZXT-K360', 'NZXT Kraken Elite 360 RGB (Màn hình LCD)', 'nzxt-kraken-elite-360-rgb-lcd', 'NZXT', 'Tản nhiệt nước 360mm có màn hình LCD IPS hiển thị nhiệt độ & GIF.', '/images/products/cooler.jpg', '5000000.00', '6490000.00', 10, 5, 41, 1, 'cmxsy3ksf001ea0vd9tabe8iv', '2026-12-18 05:09:14.552', '2026-12-18 05:38:11.752');

-- Table `ProductSpec`: 64 rows
INSERT INTO `ProductSpec` (`id`, `productId`, `socket`, `ramType`, `ramSlots`, `maxRamGb`, `ramCapacityGb`, `tdpWatt`, `psuWattage`, `formFactor`, `vgaLengthMm`, `caseMaxVgaMm`, `specJson`, `createdAt`, `updatedAt`) VALUES
  ('cmxsy3kt6001ga0vdnyssglbn', 'cmxsy3kt4001fa0vd9ee52u05', 'LGA1700', NULL, NULL, NULL, NULL, 58, NULL, NULL, NULL, NULL, '{"cores":4,"threads":8,"boostGhz":4.3}', '2026-12-18 05:09:14.008', '2026-12-18 05:09:14.008'),
  ('cmxsy3ktj001ia0vd4f0292l1', 'cmxsy3kth001ha0vdtb6titii', 'LGA1700', NULL, NULL, NULL, NULL, 65, NULL, NULL, NULL, NULL, '{"cores":10,"threads":16,"boostGhz":4.6}', '2026-12-18 05:09:14.021', '2026-12-18 05:09:14.021'),
  ('cmxsy3ktt001ka0vdkhq18v6c', 'cmxsy3kts001ja0vddgxjnk9r', 'LGA1700', NULL, NULL, NULL, NULL, 65, NULL, NULL, NULL, NULL, '{"cores":10,"threads":16,"boostGhz":4.7}', '2026-12-18 05:09:14.032', '2026-12-18 05:09:14.032'),
  ('cmxsy3ku2001ma0vdrm5q6smv', 'cmxsy3ku1001la0vdlt0y12el', 'LGA1700', NULL, NULL, NULL, NULL, 125, NULL, NULL, NULL, NULL, '{"cores":14,"threads":20,"boostGhz":5.3}', '2026-12-18 05:09:14.041', '2026-12-18 05:09:14.041'),
  ('cmxsy3kub001oa0vdsd092pd3', 'cmxsy3kua001na0vdi58693pu', 'LGA1700', NULL, NULL, NULL, NULL, 125, NULL, NULL, NULL, NULL, '{"cores":20,"threads":28,"boostGhz":5.6}', '2026-12-18 05:09:14.050', '2026-12-18 05:09:14.050'),
  ('cmxsy3kul001qa0vdae6ysvfu', 'cmxsy3kuk001pa0vd3xtj7bn9', 'LGA1851', NULL, NULL, NULL, NULL, 125, NULL, NULL, NULL, NULL, '{"cores":20,"threads":20,"boostGhz":5.5}', '2026-12-18 05:09:14.060', '2026-12-18 05:09:14.060'),
  ('cmxsy3kuu001sa0vd3k856e47', 'cmxsy3kus001ra0vd4y3fixi6', 'AM5', NULL, NULL, NULL, NULL, 65, NULL, NULL, NULL, NULL, '{"cores":6,"threads":12,"boostGhz":5.1}', '2026-12-18 05:09:14.068', '2026-12-18 05:09:14.068'),
  ('cmxsy3kv3001ua0vdsxsq7b3i', 'cmxsy3kv1001ta0vdhcta9ay0', 'AM5', NULL, NULL, NULL, NULL, 120, NULL, NULL, NULL, NULL, '{"cores":8,"threads":16,"l3CacheMb":96}', '2026-12-18 05:09:14.077', '2026-12-18 05:09:14.077'),
  ('cmxsy3kvd001wa0vddqbhgjsj', 'cmxsy3kvc001va0vd6goyffk9', 'LGA1700', 'DDR4', 2, 64, NULL, NULL, NULL, 'MATX', NULL, NULL, '{"chipset":"H610"}', '2026-12-18 05:09:14.088', '2026-12-18 05:09:14.088'),
  ('cmxsy3kvn001ya0vd1fndjcfp', 'cmxsy3kvm001xa0vdskusct2k', 'LGA1700', 'DDR4', 4, 128, NULL, NULL, NULL, 'MATX', NULL, NULL, '{"chipset":"B760","m2Slots":2}', '2026-12-18 05:09:14.098', '2026-12-18 05:09:14.098'),
  ('cmxsy3kvx0020a0vdupb0u292', 'cmxsy3kvv001za0vd181ag91u', 'LGA1700', 'DDR4', 4, 128, NULL, NULL, NULL, 'MATX', NULL, NULL, '{"wifi":true,"chipset":"B760"}', '2026-12-18 05:09:14.107', '2026-12-18 05:09:14.107'),
  ('cmxsy3kwa0022a0vde0vr7zji', 'cmxsy3kw80021a0vdrp0ltvbt', 'LGA1700', 'DDR5', 4, 192, NULL, NULL, NULL, 'MATX', NULL, NULL, '{"wifi":true,"chipset":"B760"}', '2026-12-18 05:09:14.120', '2026-12-18 05:09:14.120'),
  ('cmxsy3kwj0024a0vdz39bl74v', 'cmxsy3kwi0023a0vdvkf2cyz1', 'LGA1700', 'DDR5', 4, 192, NULL, NULL, NULL, 'ATX', NULL, NULL, '{"wifi":true,"chipset":"Z790"}', '2026-12-18 05:09:14.130', '2026-12-18 05:09:14.130'),
  ('cmxsy3kwr0026a0vdwetf5bbo', 'cmxsy3kwq0025a0vdrj33ihiy', 'LGA1851', 'DDR5', 4, 256, NULL, NULL, NULL, 'ATX', NULL, NULL, '{"wifi":true,"chipset":"Z890"}', '2026-12-18 05:09:14.138', '2026-12-18 05:09:14.138'),
  ('cmxsy3kx00028a0vd4b0l884h', 'cmxsy3kwz0027a0vdb9msbga3', 'AM5', 'DDR5', 2, 96, NULL, NULL, NULL, 'MATX', NULL, NULL, '{"chipset":"A620"}', '2026-12-18 05:09:14.147', '2026-12-18 05:09:14.147'),
  ('cmxsy3kxa002aa0vdy3hz92ls', 'cmxsy3kx90029a0vdzakx692y', 'AM5', 'DDR5', 4, 192, NULL, NULL, NULL, 'ATX', NULL, NULL, '{"wifi":true,"chipset":"B650"}', '2026-12-18 05:09:14.157', '2026-12-18 05:09:14.157'),
  ('cmxsy3kxi002ca0vdcc3ros8l', 'cmxsy3kxh002ba0vdd7ciqqwj', NULL, 'DDR4', NULL, NULL, 8, NULL, NULL, NULL, NULL, NULL, '{"speedMhz":3200,"modulesCount":1}', '2026-12-18 05:09:14.165', '2026-12-18 05:09:14.165'),
  ('cmxsy3kxs002ea0vdp4672tq8', 'cmxsy3kxr002da0vdfc0rvqxb', NULL, 'DDR4', NULL, NULL, 16, NULL, NULL, NULL, NULL, NULL, '{"speedMhz":3200,"modulesCount":1}', '2026-12-18 05:09:14.175', '2026-12-18 05:09:14.175'),
  ('cmxsy3ky2002ga0vdp1wo0erk', 'cmxsy3ky0002fa0vdl1z0a8id', NULL, 'DDR4', NULL, NULL, 16, NULL, NULL, NULL, NULL, NULL, '{"speedMhz":3200,"modulesCount":2}', '2026-12-18 05:09:14.184', '2026-12-18 05:09:14.184'),
  ('cmxsy3kya002ia0vdozhpf4l1', 'cmxsy3ky9002ha0vdggqajrjo', NULL, 'DDR4', NULL, NULL, 32, NULL, NULL, NULL, NULL, NULL, '{"speedMhz":3600,"modulesCount":2}', '2026-12-18 05:09:14.193', '2026-12-18 05:09:14.193'),
  ('cmxsy3kyj002ka0vdt24uxj8j', 'cmxsy3kyi002ja0vdyoz9tii9', NULL, 'DDR5', NULL, NULL, 16, NULL, NULL, NULL, NULL, NULL, '{"speedMhz":5600,"modulesCount":1}', '2026-12-18 05:09:14.202', '2026-12-18 05:09:14.202'),
  ('cmxsy3kys002ma0vd795gbpwj', 'cmxsy3kyq002la0vdvg515pbo', NULL, 'DDR5', NULL, NULL, 32, NULL, NULL, NULL, NULL, NULL, '{"speedMhz":6000,"modulesCount":2}', '2026-12-18 05:09:14.210', '2026-12-18 05:09:14.210'),
  ('cmxsy3kz1002oa0vdore2gosw', 'cmxsy3kz0002na0vdexmjqvjr', NULL, 'DDR5', NULL, NULL, 48, NULL, NULL, NULL, NULL, NULL, '{"speedMhz":6400,"modulesCount":2}', '2026-12-18 05:09:14.220', '2026-12-18 05:09:14.220'),
  ('cmxsy3kz8002qa0vd9umphw8p', 'cmxsy3kz7002pa0vdedzidty5', NULL, 'DDR5', NULL, NULL, 64, NULL, NULL, NULL, NULL, NULL, '{"speedMhz":6000,"modulesCount":2}', '2026-12-18 05:09:14.227', '2026-12-18 05:09:14.227'),
  ('cmxsy3kzg002sa0vdnwxq1wjy', 'cmxsy3kzf002ra0vd6ilp4y6a', NULL, NULL, NULL, NULL, NULL, 132, NULL, NULL, 193, NULL, '{"vramGb":8,"chipset":"RX 6600"}', '2026-12-18 05:09:14.235', '2026-12-18 05:09:14.235'),
  ('cmxsy3kzo002ua0vd6copj2kk', 'cmxsy3kzn002ta0vdp0b7yabv', NULL, NULL, NULL, NULL, NULL, 165, NULL, NULL, 282, NULL, '{"vramGb":8,"chipset":"RX 7600"}', '2026-12-18 05:09:14.243', '2026-12-18 05:09:14.243'),
  ('cmxsy3kzx002wa0vd5x4xs416', 'cmxsy3kzw002va0vdzmfxvq27', NULL, NULL, NULL, NULL, NULL, 170, NULL, NULL, 235, NULL, '{"vramGb":12,"chipset":"RTX 3060"}', '2026-12-18 05:09:14.252', '2026-12-18 05:09:14.252'),
  ('cmxsy3l06002ya0vdnnka6523', 'cmxsy3l05002xa0vd429akaed', NULL, NULL, NULL, NULL, NULL, 115, NULL, NULL, 227, NULL, '{"vramGb":8,"chipset":"RTX 4060"}', '2026-12-18 05:09:14.261', '2026-12-18 05:09:14.261'),
  ('cmxsy3l0g0030a0vdudnhlula', 'cmxsy3l0e002za0vdtd0dpulp', NULL, NULL, NULL, NULL, NULL, 160, NULL, NULL, 272, NULL, '{"vramGb":8,"chipset":"RTX 4060 Ti"}', '2026-12-18 05:09:14.270', '2026-12-18 05:09:14.270'),
  ('cmxsy3l0p0032a0vdk5y2b4s9', 'cmxsy3l0n0031a0vd2xbpd6nw', NULL, NULL, NULL, NULL, NULL, 220, NULL, NULL, 301, NULL, '{"vramGb":12,"chipset":"RTX 4070 SUPER"}', '2026-12-18 05:09:14.279', '2026-12-18 05:09:14.279'),
  ('cmxsy3l0x0034a0vd2kaegzc9', 'cmxsy3l0w0033a0vd4hhb0ijs', NULL, NULL, NULL, NULL, NULL, 285, NULL, NULL, 307, NULL, '{"vramGb":16,"chipset":"RTX 4070 Ti SUPER"}', '2026-12-18 05:09:14.288', '2026-12-18 05:09:14.288'),
  ('cmxsy3l150036a0vd0sic41ut', 'cmxsy3l140035a0vd9sx8d5bz', NULL, NULL, NULL, NULL, NULL, 320, NULL, NULL, 357, NULL, '{"vramGb":16,"chipset":"RTX 4080 SUPER"}', '2026-12-18 05:09:14.296', '2026-12-18 05:09:14.296'),
  ('cmxsy3l1f0038a0vdkgmfwzm2', 'cmxsy3l1d0037a0vds688fcse', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'M.2 2280', NULL, NULL, '{"readMbS":3500,"capacityGb":500}', '2026-12-18 05:09:14.305', '2026-12-18 05:09:14.305'),
  ('cmxsy3l1n003aa0vdj8vemkng', 'cmxsy3l1l0039a0vd2zqjdvy8', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'M.2 2280', NULL, NULL, '{"readMbS":4000,"capacityGb":500}', '2026-12-18 05:09:14.313', '2026-12-18 05:09:14.313'),
  ('cmxsy3l1u003ca0vdeo2pyp8n', 'cmxsy3l1t003ba0vdy9q4wwj0', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'M.2 2280', NULL, NULL, '{"readMbS":5000,"capacityGb":1000}', '2026-12-18 05:09:14.321', '2026-12-18 05:09:14.321'),
  ('cmxsy3l22003ea0vdotvl6qip', 'cmxsy3l21003da0vdhl3r1rt7', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'M.2 2280', NULL, NULL, '{"readMbS":7000,"capacityGb":1000}', '2026-12-18 05:09:14.329', '2026-12-18 05:09:14.329'),
  ('cmxsy3l2a003ga0vdn4lp9hjq', 'cmxsy3l29003fa0vd3l5d44bv', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'M.2 2280', NULL, NULL, '{"readMbS":7300,"capacityGb":1000}', '2026-12-18 05:09:14.337', '2026-12-18 05:09:14.337'),
  ('cmxsy3l2j003ia0vdtf4pdgry', 'cmxsy3l2h003ha0vd3iljf02f', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'M.2 2280', NULL, NULL, '{"readMbS":7450,"capacityGb":1000}', '2026-12-18 05:09:14.345', '2026-12-18 05:09:14.345'),
  ('cmxsy3l2r003ka0vd03zokt36', 'cmxsy3l2p003ja0vdx3kck3dz', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'M.2 2280', NULL, NULL, '{"readMbS":7450,"capacityGb":2000}', '2026-12-18 05:09:14.353', '2026-12-18 05:09:14.353'),
  ('cmxsy3l2y003ma0vdmp3988zb', 'cmxsy3l2x003la0vdl1spfov0', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'M.2 2280', NULL, NULL, '{"readMbS":12400,"capacityGb":2000}', '2026-12-18 05:09:14.361', '2026-12-18 05:09:14.361'),
  ('cmxsy3l36003oa0vdtc8ixz1s', 'cmxsy3l35003na0vdupgwvaw5', NULL, NULL, NULL, NULL, NULL, NULL, 550, 'ATX', NULL, NULL, '{"efficiency":"80 Plus Bronze"}', '2026-12-18 05:09:14.369', '2026-12-18 05:09:14.369'),
  ('cmxsy3l3c003qa0vdlp7gkm2o', 'cmxsy3l3b003pa0vdaerl1dsr', NULL, NULL, NULL, NULL, NULL, NULL, 650, 'ATX', NULL, NULL, '{"efficiency":"80 Plus Bronze"}', '2026-12-18 05:09:14.375', '2026-12-18 05:09:14.375'),
  ('cmxsy3l3l003sa0vdexqe6t3s', 'cmxsy3l3k003ra0vdoazc37uh', NULL, NULL, NULL, NULL, NULL, NULL, 650, 'ATX', NULL, NULL, '{"efficiency":"80 Plus Bronze"}', '2026-12-18 05:09:14.384', '2026-12-18 05:09:14.384'),
  ('cmxsy3l3v003ua0vdytk9i2sw', 'cmxsy3l3u003ta0vdmds551xm', NULL, NULL, NULL, NULL, NULL, NULL, 750, 'ATX', NULL, NULL, '{"efficiency":"80 Plus Bronze"}', '2026-12-18 05:09:14.394', '2026-12-18 05:09:14.394'),
  ('cmxsy3l43003wa0vdcbkjue3s', 'cmxsy3l41003va0vdypv49bdi', NULL, NULL, NULL, NULL, NULL, NULL, 750, 'ATX', NULL, NULL, '{"atx3":true,"efficiency":"80 Plus Gold"}', '2026-12-18 05:09:14.402', '2026-12-18 05:09:14.402'),
  ('cmxsy3l4b003ya0vdk2cdyvfx', 'cmxsy3l4a003xa0vdlf34zd9r', NULL, NULL, NULL, NULL, NULL, NULL, 850, 'ATX', NULL, NULL, '{"atx3":true,"efficiency":"80 Plus Gold"}', '2026-12-18 05:09:14.410', '2026-12-18 05:09:14.410'),
  ('cmxsy3l4j0040a0vdk2srk2al', 'cmxsy3l4h003za0vd8e9oxj3x', NULL, NULL, NULL, NULL, NULL, NULL, 1000, 'ATX', NULL, NULL, '{"atx3":true,"efficiency":"80 Plus Gold"}', '2026-12-18 05:09:14.417', '2026-12-18 05:09:14.417'),
  ('cmxsy3l4q0042a0vd340x1b9g', 'cmxsy3l4p0041a0vdvqer50ur', NULL, NULL, NULL, NULL, NULL, NULL, 1000, 'ATX', NULL, NULL, '{"atx3":true,"efficiency":"80 Plus Platinum"}', '2026-12-18 05:09:14.425', '2026-12-18 05:09:14.425'),
  ('cmxsy3l4x0044a0vdzv5f4oxj', 'cmxsy3l4w0043a0vd4rmi4vik', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'MATX', NULL, 280, '{"includedFans":3}', '2026-12-18 05:09:14.432', '2026-12-18 05:09:14.432'),
  ('cmxsy3l550046a0vdrofmq1f4', 'cmxsy3l540045a0vdiafzxfgz', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'MATX', NULL, 320, '{"includedFans":1}', '2026-12-18 05:09:14.440', '2026-12-18 05:09:14.440'),
  ('cmxsy3l5d0048a0vdyuuez0wp', 'cmxsy3l5c0047a0vdz475hbi2', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'MATX', NULL, 330, '{"includedFans":4}', '2026-12-18 05:09:14.448', '2026-12-18 05:09:14.448'),
  ('cmxsy3l5k004aa0vdjoawz2wu', 'cmxsy3l5j0049a0vd0f09a2s5', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'ATX', NULL, 400, '{"includedFans":4}', '2026-12-18 05:09:14.455', '2026-12-18 05:09:14.455'),
  ('cmxsy3l5r004ca0vdg2mjko12', 'cmxsy3l5q004ba0vdaw9fbzkv', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'ATX', NULL, 360, '{"includedFans":2}', '2026-12-18 05:09:14.462', '2026-12-18 05:09:14.462'),
  ('cmxsy3l60004ea0vd5v6lde0a', 'cmxsy3l5y004da0vdqkx3ki84', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'ATX', NULL, 365, '{"includedFans":3}', '2026-12-18 05:09:14.471', '2026-12-18 05:09:14.471'),
  ('cmxsy3l68004ga0vdahw3jxn9', 'cmxsy3l67004fa0vdrndpenrj', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'EATX', NULL, 422, '{"includedFans":0}', '2026-12-18 05:09:14.479', '2026-12-18 05:09:14.479'),
  ('cmxsy3l6g004ia0vdsxp1zzk2', 'cmxsy3l6f004ha0vde9ciyxkk', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'ITX', NULL, 330, '{"includedFans":2}', '2026-12-18 05:09:14.487', '2026-12-18 05:09:14.487'),
  ('cmxsy3l6n004ka0vdvw8x2qrl', 'cmxsy3l6m004ja0vdi6x1ayez', NULL, NULL, NULL, NULL, NULL, 180, NULL, NULL, NULL, NULL, '{"type":"AIR","supportedSockets":"LGA1700,LGA1851,AM5"}', '2026-12-18 05:09:14.494', '2026-12-18 05:09:14.494'),
  ('cmxsy3l6u004ma0vd3txrphss', 'cmxsy3l6t004la0vdh3e8sflo', NULL, NULL, NULL, NULL, NULL, 220, NULL, NULL, NULL, NULL, '{"type":"AIR","supportedSockets":"LGA1700,LGA1851,AM5"}', '2026-12-18 05:09:14.501', '2026-12-18 05:09:14.501'),
  ('cmxsy3l71004oa0vdauzbnfca', 'cmxsy3l70004na0vdfx0yygxv', NULL, NULL, NULL, NULL, NULL, 260, NULL, NULL, NULL, NULL, '{"type":"AIR","supportedSockets":"LGA1700,LGA1851,AM5"}', '2026-12-18 05:09:14.508', '2026-12-18 05:09:14.508'),
  ('cmxsy3l79004qa0vd9yfyz1hs', 'cmxsy3l78004pa0vd5rehyfmb', NULL, NULL, NULL, NULL, NULL, 280, NULL, NULL, NULL, NULL, '{"type":"AIR","supportedSockets":"LGA1700,LGA1851,AM5"}', '2026-12-18 05:09:14.516', '2026-12-18 05:09:14.516'),
  ('cmxsy3l7j004sa0vdnxp6lwh8', 'cmxsy3l7i004ra0vd142j8lrt', NULL, NULL, NULL, NULL, NULL, 250, NULL, NULL, NULL, NULL, '{"type":"AIO_240","supportedSockets":"LGA1700,LGA1851,AM5"}', '2026-12-18 05:09:14.526', '2026-12-18 05:09:14.526'),
  ('cmxsy3l7r004ua0vd9bnr3kmo', 'cmxsy3l7q004ta0vdg38dcdqw', NULL, NULL, NULL, NULL, NULL, 280, NULL, NULL, NULL, NULL, '{"type":"AIO_240","supportedSockets":"LGA1700,LGA1851,AM5"}', '2026-12-18 05:09:14.534', '2026-12-18 05:09:14.534'),
  ('cmxsy3l80004wa0vdqmr593kj', 'cmxsy3l7z004va0vd2svbxmb5', NULL, NULL, NULL, NULL, NULL, 300, NULL, NULL, NULL, NULL, '{"type":"AIO_360","supportedSockets":"LGA1700,LGA1851,AM5"}', '2026-12-18 05:09:14.543', '2026-12-18 05:09:14.543'),
  ('cmxsy3l89004ya0vdcub0p32c', 'cmxsy3l88004xa0vdpzc58mxl', NULL, NULL, NULL, NULL, NULL, 320, NULL, NULL, NULL, NULL, '{"type":"AIO_360","supportedSockets":"LGA1700,LGA1851,AM5"}', '2026-12-18 05:09:14.552', '2026-12-18 05:09:14.552');

-- Table `PcBuild`: 5 rows
INSERT INTO `PcBuild` (`id`, `buildName`, `shareCode`, `targetSegment`, `totalPrice`, `totalWattage`, `isCompatible`, `userId`, `createdAt`, `updatedAt`) VALUES
  ('cmxsy3lro00pma0vdd3vpi6ds', 'TechForge X3D Competitive Esports #31', 'TFB-00031', 'WORKSTATION', '55920000.00', 505, 1, 'cmxsy3kqz0002a0vdakdkilf0', '2026-07-24 06:45:49.000', '2026-12-18 05:09:15.252'),
  ('cmxsy3n4k02gda0vdjma9lgcz', 'TechForge Gaming Quốc Dân 1080p #121', 'TFB-00121', 'GAMING', '20980000.00', 280, 1, 'cmxsy3kqz0003a0vdanmxjdn0', '2026-10-28 20:29:33.000', '2026-12-18 05:09:17.012'),
  ('cmxsy3nce02t9a0vdo0j2yr0k', 'TechForge X3D Competitive Esports #139', 'TFB-00139', 'WORKSTATION', '55920000.00', 505, 1, 'cmxsy3kqz0003a0vdanmxjdn0', '2026-11-13 05:39:40.000', '2026-12-18 05:09:17.294'),
  ('cmxsy3nka035ya0vdm09l2hoz', 'TechForge Office & Đồ họa nhẹ #157', 'TFB-00157', 'GAMING', '14190000.00', 290, 1, 'cmxsy3kqz0003a0vdanmxjdn0', '2026-11-30 23:50:28.000', '2026-12-18 05:09:17.578'),
  ('cmxsy3nqm03eda0vdl0zrwszl', 'TechForge Workstation & 4K Pro #169', 'TFB-00169', 'WORKSTATION', '70920000.00', 545, 1, 'cmxsy3kqz0003a0vdanmxjdn0', '2026-12-10 22:06:16.000', '2026-12-18 05:09:17.806');

-- Table `PcBuildItem`: 40 rows
INSERT INTO `PcBuildItem` (`id`, `buildId`, `productId`, `slotRole`, `quantity`, `createdAt`) VALUES
  ('cmxsy3lrp00pna0vdcj6sb91w', 'cmxsy3lro00pma0vdd3vpi6ds', 'cmxsy3kv1001ta0vdhcta9ay0', 'CPU', 1, '2026-12-18 05:09:15.252'),
  ('cmxsy3lrp00poa0vd35bqam0f', 'cmxsy3lro00pma0vdd3vpi6ds', 'cmxsy3kx90029a0vdzakx692y', 'MAINBOARD', 1, '2026-12-18 05:09:15.252'),
  ('cmxsy3lrp00ppa0vdtsqpuiy5', 'cmxsy3lro00pma0vdd3vpi6ds', 'cmxsy3kyq002la0vdvg515pbo', 'RAM', 1, '2026-12-18 05:09:15.252'),
  ('cmxsy3lrp00pqa0vd4tw8qp29', 'cmxsy3lro00pma0vdd3vpi6ds', 'cmxsy3l0w0033a0vd4hhb0ijs', 'VGA', 1, '2026-12-18 05:09:15.252'),
  ('cmxsy3lrp00pra0vdf69ncnw3', 'cmxsy3lro00pma0vdd3vpi6ds', 'cmxsy3l29003fa0vd3l5d44bv', 'SSD', 1, '2026-12-18 05:09:15.252'),
  ('cmxsy3lrp00psa0vdqsyrw3ah', 'cmxsy3lro00pma0vdd3vpi6ds', 'cmxsy3l4a003xa0vdlf34zd9r', 'PSU', 1, '2026-12-18 05:09:15.252'),
  ('cmxsy3lrp00pta0vdu783qj7f', 'cmxsy3lro00pma0vdd3vpi6ds', 'cmxsy3l5y004da0vdqkx3ki84', 'CASE', 1, '2026-12-18 05:09:15.252'),
  ('cmxsy3lrp00pua0vdwq4q7h7i', 'cmxsy3lro00pma0vdd3vpi6ds', 'cmxsy3l7z004va0vd2svbxmb5', 'COOLER', 1, '2026-12-18 05:09:15.252'),
  ('cmxsy3n4l02gea0vdq9azgwcd', 'cmxsy3n4k02gda0vdjma9lgcz', 'cmxsy3kth001ha0vdtb6titii', 'CPU', 1, '2026-12-18 05:09:17.012'),
  ('cmxsy3n4l02gfa0vdfb9sxgqm', 'cmxsy3n4k02gda0vdjma9lgcz', 'cmxsy3kvm001xa0vdskusct2k', 'MAINBOARD', 1, '2026-12-18 05:09:17.012'),
  ('cmxsy3n4l02gga0vdgt1zsznk', 'cmxsy3n4k02gda0vdjma9lgcz', 'cmxsy3kxr002da0vdfc0rvqxb', 'RAM', 1, '2026-12-18 05:09:17.012'),
  ('cmxsy3n4l02gha0vdmf449f6b', 'cmxsy3n4k02gda0vdjma9lgcz', 'cmxsy3l05002xa0vd429akaed', 'VGA', 1, '2026-12-18 05:09:17.012'),
  ('cmxsy3n4l02gia0vdymlfrrvb', 'cmxsy3n4k02gda0vdjma9lgcz', 'cmxsy3l1d0037a0vds688fcse', 'SSD', 1, '2026-12-18 05:09:17.012'),
  ('cmxsy3n4l02gja0vdj2awl84u', 'cmxsy3n4k02gda0vdjma9lgcz', 'cmxsy3l3b003pa0vdaerl1dsr', 'PSU', 1, '2026-12-18 05:09:17.012'),
  ('cmxsy3n4l02gka0vdkyz3r97o', 'cmxsy3n4k02gda0vdjma9lgcz', 'cmxsy3l5c0047a0vdz475hbi2', 'CASE', 1, '2026-12-18 05:09:17.012'),
  ('cmxsy3n4l02gla0vd8082fb2w', 'cmxsy3n4k02gda0vdjma9lgcz', 'cmxsy3l6m004ja0vdi6x1ayez', 'COOLER', 1, '2026-12-18 05:09:17.012'),
  ('cmxsy3ncf02taa0vdlmutk1p0', 'cmxsy3nce02t9a0vdo0j2yr0k', 'cmxsy3kv1001ta0vdhcta9ay0', 'CPU', 1, '2026-12-18 05:09:17.294'),
  ('cmxsy3ncf02tba0vdj42jf3ri', 'cmxsy3nce02t9a0vdo0j2yr0k', 'cmxsy3kx90029a0vdzakx692y', 'MAINBOARD', 1, '2026-12-18 05:09:17.294'),
  ('cmxsy3ncf02tca0vduzsm3vlq', 'cmxsy3nce02t9a0vdo0j2yr0k', 'cmxsy3kyq002la0vdvg515pbo', 'RAM', 1, '2026-12-18 05:09:17.294'),
  ('cmxsy3ncf02tda0vd2vwndgu1', 'cmxsy3nce02t9a0vdo0j2yr0k', 'cmxsy3l0w0033a0vd4hhb0ijs', 'VGA', 1, '2026-12-18 05:09:17.294'),
  ('cmxsy3ncf02tea0vdkmi9mn9v', 'cmxsy3nce02t9a0vdo0j2yr0k', 'cmxsy3l29003fa0vd3l5d44bv', 'SSD', 1, '2026-12-18 05:09:17.294'),
  ('cmxsy3ncf02tfa0vdrbzs0h1o', 'cmxsy3nce02t9a0vdo0j2yr0k', 'cmxsy3l4a003xa0vdlf34zd9r', 'PSU', 1, '2026-12-18 05:09:17.294'),
  ('cmxsy3ncf02tga0vd88beprwq', 'cmxsy3nce02t9a0vdo0j2yr0k', 'cmxsy3l5y004da0vdqkx3ki84', 'CASE', 1, '2026-12-18 05:09:17.294'),
  ('cmxsy3ncf02tha0vditylpbxl', 'cmxsy3nce02t9a0vdo0j2yr0k', 'cmxsy3l7z004va0vd2svbxmb5', 'COOLER', 1, '2026-12-18 05:09:17.294'),
  ('cmxsy3nkd035za0vdm818z23q', 'cmxsy3nka035ya0vdm09l2hoz', 'cmxsy3kt4001fa0vd9ee52u05', 'CPU', 1, '2026-12-18 05:09:17.578'),
  ('cmxsy3nkd0360a0vdqccuxkuq', 'cmxsy3nka035ya0vdm09l2hoz', 'cmxsy3kvc001va0vd6goyffk9', 'MAINBOARD', 1, '2026-12-18 05:09:17.578'),
  ('cmxsy3nkd0361a0vd2bljt695', 'cmxsy3nka035ya0vdm09l2hoz', 'cmxsy3kxh002ba0vdd7ciqqwj', 'RAM', 2, '2026-12-18 05:09:17.578'),
  ('cmxsy3nkd0362a0vdft0wptz5', 'cmxsy3nka035ya0vdm09l2hoz', 'cmxsy3kzf002ra0vd6ilp4y6a', 'VGA', 1, '2026-12-18 05:09:17.578'),
  ('cmxsy3nkd0363a0vd5khh0mc1', 'cmxsy3nka035ya0vdm09l2hoz', 'cmxsy3l1l0039a0vd2zqjdvy8', 'SSD', 1, '2026-12-18 05:09:17.578'),
  ('cmxsy3nkd0364a0vdr91nexte', 'cmxsy3nka035ya0vdm09l2hoz', 'cmxsy3l35003na0vdupgwvaw5', 'PSU', 1, '2026-12-18 05:09:17.578'),
  ('cmxsy3nkd0365a0vdn3khfhkv', 'cmxsy3nka035ya0vdm09l2hoz', 'cmxsy3l4w0043a0vd4rmi4vik', 'CASE', 1, '2026-12-18 05:09:17.578'),
  ('cmxsy3nkd0366a0vd9ulq0lnx', 'cmxsy3nka035ya0vdm09l2hoz', 'cmxsy3l6m004ja0vdi6x1ayez', 'COOLER', 1, '2026-12-18 05:09:17.578'),
  ('cmxsy3nqn03eea0vdmnvrrdnd', 'cmxsy3nqm03eda0vdl0zrwszl', 'cmxsy3kua001na0vdi58693pu', 'CPU', 1, '2026-12-18 05:09:17.806'),
  ('cmxsy3nqn03efa0vdnlslq0bw', 'cmxsy3nqm03eda0vdl0zrwszl', 'cmxsy3kwi0023a0vdvkf2cyz1', 'MAINBOARD', 1, '2026-12-18 05:09:17.806'),
  ('cmxsy3nqn03ega0vd5zgk03zj', 'cmxsy3nqm03eda0vdl0zrwszl', 'cmxsy3kz7002pa0vdedzidty5', 'RAM', 1, '2026-12-18 05:09:17.806'),
  ('cmxsy3nqn03eha0vdy3goo6r7', 'cmxsy3nqm03eda0vdl0zrwszl', 'cmxsy3l140035a0vd9sx8d5bz', 'VGA', 1, '2026-12-18 05:09:17.806'),
  ('cmxsy3nqn03eia0vdychrdb39', 'cmxsy3nqm03eda0vdl0zrwszl', 'cmxsy3l2p003ja0vdx3kck3dz', 'SSD', 1, '2026-12-18 05:09:17.806'),
  ('cmxsy3nqn03eja0vdnhpp5ez6', 'cmxsy3nqm03eda0vdl0zrwszl', 'cmxsy3l4a003xa0vdlf34zd9r', 'PSU', 1, '2026-12-18 05:09:17.806'),
  ('cmxsy3nqn03eka0vdlucjpb6r', 'cmxsy3nqm03eda0vdl0zrwszl', 'cmxsy3l5y004da0vdqkx3ki84', 'CASE', 1, '2026-12-18 05:09:17.806'),
  ('cmxsy3nqn03ela0vdmfl6lpuz', 'cmxsy3nqm03eda0vdl0zrwszl', 'cmxsy3l7z004va0vd2svbxmb5', 'COOLER', 1, '2026-12-18 05:09:17.806');

-- Table `Quotation`: 5 rows
INSERT INTO `Quotation` (`id`, `verifyCode`, `buildId`, `userId`, `customerName`, `customerEmail`, `totalAmount`, `docHashSha256`, `digitalSignature`, `publicKeyId`, `expiresAt`, `isRevoked`, `createdAt`) VALUES
  ('cmxsy3lrr00pva0vdt6miu0tp', 'TFQ-000016', 'cmxsy3lro00pma0vdd3vpi6ds', 'cmxsy3kqz0002a0vdakdkilf0', 'Trần Quốc Bảo (Customer)', 'customer@techforge.vn', '55920000.00', '93420a1bf2353747876537092445a42f2516ef031fedb7388a94b732427e4888', 'b3b9+DfF166wJP7rqSpvwA9Qj8ltCl6z59ujJG4cuHQ=', 'techforge-rsa-v1', '2026-08-07 06:45:49.000', 0, '2026-07-24 06:45:49.000'),
  ('cmxsy3n4o02gma0vd9zf87vpz', 'TFQ-000061', 'cmxsy3n4k02gda0vdjma9lgcz', 'cmxsy3kqz0003a0vdanmxjdn0', 'Lê Phương Quân', 'khachhang21@techforge.vn', '20980000.00', 'fd1dd00bcc6b5ee5cbc66f402201f9581aa361f8d57512799ab4c2620755b6a5', '457ftye3zYhe156elcMg/Xk7ANkec9YrJZYd5uhZxNo=', 'techforge-rsa-v1', '2026-11-11 20:29:33.000', 0, '2026-10-28 20:29:33.000'),
  ('cmxsy3nch02tia0vdj8ia7jhq', 'TFQ-000070', 'cmxsy3nce02t9a0vdo0j2yr0k', 'cmxsy3kqz0003a0vdanmxjdn0', 'Bùi Hải Khoa', 'khachhang15@techforge.vn', '55920000.00', 'e2d4aa2e5b86bcf79990411dd6337028353e49406bbd80e0b64524ead1846a17', 'g0Oy4fLv2CSebte94bU+BMJnZ5TTWBLE2Gge34lDRRA=', 'techforge-rsa-v1', '2026-11-27 05:39:40.000', 0, '2026-11-13 05:39:40.000'),
  ('cmxsy3nkh0367a0vdje484pb2', 'TFQ-000079', 'cmxsy3nka035ya0vdm09l2hoz', 'cmxsy3kqz0003a0vdanmxjdn0', 'Vũ Đức Duy', 'khachhang01@techforge.vn', '14190000.00', '3388867f28b33bc355f7f236156908723f9355e3d340124e97917f5a29cabbc5', 'iV2mgP3nRnzp0fiHzUxnOCWdKXmtqaxKZremcSc8+Qk=', 'techforge-rsa-v1', '2026-12-14 23:50:28.000', 0, '2026-11-30 23:50:28.000'),
  ('cmxsy3nqq03ema0vdn60aazml', 'TFQ-000085', 'cmxsy3nqm03eda0vdl0zrwszl', 'cmxsy3kqz0003a0vdanmxjdn0', 'Huỳnh Minh Huy', 'khachhang24@techforge.vn', '70920000.00', '110eb9612b2b798739b07f9663d0710e0fd6806f15d3f30f982aadf42bc8a230', 'baAcbZWJPkUn0z2wyqXZ73Jh/GFkF6dXKch8dt4sODI=', 'techforge-rsa-v1', '2026-12-24 22:06:16.000', 0, '2026-12-10 22:06:16.000');

-- Table `Order`: 8 rows
INSERT INTO `Order` (`id`, `orderCode`, `userId`, `buildId`, `customerName`, `customerPhone`, `customerEmail`, `shippingAddress`, `status`, `paymentMethod`, `installmentMonths`, `totalAmount`, `utmSource`, `utmCampaign`, `note`, `createdAt`, `updatedAt`) VALUES
  ('cmxsy3lrv00pwa0vd8jowzqo7', 'TFO-20260724-0067', 'cmxsy3kqz0002a0vdakdkilf0', 'cmxsy3lro00pma0vdd3vpi6ds', 'Trần Quốc Bảo (Customer)', '0901000003', 'customer@techforge.vn', '102 Cầu Giấy, Hà Nội', 'SHIPPED', 'VNPAY', NULL, '55920000.00', 'user_share', 'share_build_link', NULL, '2026-07-24 06:45:49.000', '2026-12-18 05:09:15.259'),
  ('cmxsy3mtu024ba0vd488bddta', 'TFO-20261008-0227', 'cmxsy3kqz0003a0vdanmxjdn0', NULL, 'Nguyễn Anh Tuấn', '0934146940', 'khachhang35@techforge.vn', '412 Cách Mạng Tháng 8, Quận 3, TP.HCM', 'DELIVERED', 'VNPAY', NULL, '9570000.00', 'social_ads', 'fb_buildpc_q4', NULL, '2026-10-08 09:42:41.000', '2026-12-18 05:09:16.626'),
  ('cmxsy3my4028ma0vd30a846q2', 'TFO-20261012-0241', 'cmxsy3kqz0003a0vdanmxjdn0', NULL, 'Hoàng Đức Vy', '0969491173', 'khachhang39@techforge.vn', '74 Phan Đăng Lưu, Phú Nhuận, TP.HCM', 'DELIVERED', 'INSTALLMENT', 12, '6180000.00', 'user_share', 'share_build_link', NULL, '2026-10-12 09:22:43.000', '2026-12-18 05:09:16.780'),
  ('cmxsy3n4p02gna0vd089zoofg', 'TFO-20261029-0267', 'cmxsy3kqz0003a0vdanmxjdn0', 'cmxsy3n4k02gda0vdjma9lgcz', 'Lê Phương Quân', '0978650147', 'khachhang21@techforge.vn', '245 Nguyễn Thị Minh Khai, Quận 1, TP.HCM', 'DELIVERED', 'COD', NULL, '20980000.00', 'user_share', 'share_build_link', NULL, '2026-10-28 20:29:33.000', '2026-12-18 05:09:17.017'),
  ('cmxsy3n7i02l6a0vd3qi7qj7v', 'TFO-20261102-0281', 'cmxsy3kqz0009a0vdjzn0mkne', NULL, 'Bùi Minh Quân', '0963142638', 'khachhang07@techforge.vn', '245 Nguyễn Thị Minh Khai, Quận 1, TP.HCM', 'DELIVERED', 'VNPAY', NULL, '13550000.00', 'direct', NULL, NULL, '2026-11-01 23:50:23.000', '2026-12-18 05:09:17.118'),
  ('cmxsy3ncj02tja0vddu5po45j', 'TFO-20261113-0307', 'cmxsy3kqz0003a0vdanmxjdn0', 'cmxsy3nce02t9a0vdo0j2yr0k', 'Bùi Hải Khoa', '0935185817', 'khachhang15@techforge.vn', '74 Phan Đăng Lưu, Phú Nhuận, TP.HCM', 'DELIVERED', 'COD', NULL, '55920000.00', 'email_remarketing', 'quote_followup', NULL, '2026-11-13 05:39:40.000', '2026-12-18 05:09:17.299'),
  ('cmxsy3nkj0368a0vdxk50ofwk', 'TFO-20261201-0347', 'cmxsy3kqz0003a0vdanmxjdn0', 'cmxsy3nka035ya0vdm09l2hoz', 'Vũ Đức Duy', '0979127810', 'khachhang01@techforge.vn', '102 Cầu Giấy, Hà Nội', 'DELIVERED', 'VNPAY', NULL, '14190000.00', 'user_share', 'share_build_link', NULL, '2026-11-30 23:50:28.000', '2026-12-18 05:09:17.587'),
  ('cmxsy3nqt03ena0vdrtd9q31c', 'TFO-20261211-0374', 'cmxsy3kqz0003a0vdanmxjdn0', 'cmxsy3nqm03eda0vdl0zrwszl', 'Huỳnh Minh Huy', '0956140672', 'khachhang24@techforge.vn', '35 Lê Duẩn, Hải Châu, Đà Nẵng', 'CONFIRMED', 'VNPAY', NULL, '70920000.00', 'seo_organic', NULL, NULL, '2026-12-10 22:06:16.000', '2026-12-18 05:09:17.813');

-- Table `OrderItem`: 49 rows
INSERT INTO `OrderItem` (`id`, `orderId`, `productId`, `quantity`, `unitPrice`, `unitCost`) VALUES
  ('cmxsy3lrw00pxa0vdosoxh9zn', 'cmxsy3lrv00pwa0vd8jowzqo7', 'cmxsy3kv1001ta0vdhcta9ay0', 1, '10490000.00', '9440000.00'),
  ('cmxsy3lrw00pya0vd5yv1rpcz', 'cmxsy3lrv00pwa0vd8jowzqo7', 'cmxsy3kx90029a0vdzakx692y', 1, '5690000.00', '4840000.00'),
  ('cmxsy3lrw00pza0vdz8rs7sxh', 'cmxsy3lrv00pwa0vd8jowzqo7', 'cmxsy3kyq002la0vdvg515pbo', 1, '3390000.00', '2810000.00'),
  ('cmxsy3lrw00q0a0vdfsnjqqeo', 'cmxsy3lrv00pwa0vd8jowzqo7', 'cmxsy3l0w0033a0vd4hhb0ijs', 1, '24490000.00', '22040000.00'),
  ('cmxsy3lrw00q1a0vdh851f4as', 'cmxsy3lrv00pwa0vd8jowzqo7', 'cmxsy3l29003fa0vd3l5d44bv', 1, '2590000.00', '2180000.00'),
  ('cmxsy3lrw00q2a0vdvay1dhkg', 'cmxsy3lrv00pwa0vd8jowzqo7', 'cmxsy3l4a003xa0vdlf34zd9r', 1, '3390000.00', '2610000.00'),
  ('cmxsy3lrw00q3a0vd7qqhid61', 'cmxsy3lrv00pwa0vd8jowzqo7', 'cmxsy3l5y004da0vdqkx3ki84', 1, '2990000.00', '2240000.00'),
  ('cmxsy3lrw00q4a0vdfnjiybng', 'cmxsy3lrv00pwa0vd8jowzqo7', 'cmxsy3l7z004va0vd2svbxmb5', 1, '2890000.00', '2200000.00'),
  ('cmxsy3mtv024ca0vdnocows9r', 'cmxsy3mtu024ba0vd488bddta', 'cmxsy3l2h003ha0vd3iljf02f', 1, '2790000.00', '2340000.00'),
  ('cmxsy3mtv024da0vde0wlv7zw', 'cmxsy3mtu024ba0vd488bddta', 'cmxsy3kyq002la0vdvg515pbo', 2, '3390000.00', '2810000.00'),
  ('cmxsy3my5028na0vd85rnolva', 'cmxsy3my4028ma0vd30a846q2', 'cmxsy3l2h003ha0vd3iljf02f', 1, '2790000.00', '2340000.00'),
  ('cmxsy3my5028oa0vdiegdrzly', 'cmxsy3my4028ma0vd30a846q2', 'cmxsy3kyq002la0vdvg515pbo', 1, '3390000.00', '2810000.00'),
  ('cmxsy3n4q02goa0vdb3lmqab2', 'cmxsy3n4p02gna0vd089zoofg', 'cmxsy3kth001ha0vdtb6titii', 1, '4690000.00', '4130000.00'),
  ('cmxsy3n4q02gpa0vdpk8r8nhs', 'cmxsy3n4p02gna0vd089zoofg', 'cmxsy3kvm001xa0vdskusct2k', 1, '2890000.00', '2430000.00'),
  ('cmxsy3n4q02gqa0vdb94ghhno', 'cmxsy3n4p02gna0vd089zoofg', 'cmxsy3kxr002da0vdfc0rvqxb', 1, '990000.00', '790000.00'),
  ('cmxsy3n4q02gra0vdwk56yxox', 'cmxsy3n4p02gna0vd089zoofg', 'cmxsy3l05002xa0vd429akaed', 1, '8290000.00', '7380000.00'),
  ('cmxsy3n4q02gsa0vdzasqgtfh', 'cmxsy3n4p02gna0vd089zoofg', 'cmxsy3l1d0037a0vds688fcse', 1, '990000.00', '800000.00'),
  ('cmxsy3n4q02gta0vdeub6yxdb', 'cmxsy3n4p02gna0vd089zoofg', 'cmxsy3l3b003pa0vdaerl1dsr', 1, '1390000.00', '1030000.00'),
  ('cmxsy3n4q02gua0vdi2q7z32s', 'cmxsy3n4p02gna0vd089zoofg', 'cmxsy3l5c0047a0vdz475hbi2', 1, '1290000.00', '930000.00'),
  ('cmxsy3n4q02gva0vda96vpvs9', 'cmxsy3n4p02gna0vd089zoofg', 'cmxsy3l6m004ja0vdi6x1ayez', 1, '450000.00', '320000.00'),
  ('cmxsy3n7j02l7a0vdr607a7pm', 'cmxsy3n7i02l6a0vd3qi7qj7v', 'cmxsy3kus001ra0vd4y3fixi6', 1, '4990000.00', '4390000.00'),
  ('cmxsy3n7j02l8a0vdksst91s5', 'cmxsy3n7i02l6a0vd3qi7qj7v', 'cmxsy3kwz0027a0vdb9msbga3', 1, '2590000.00', '2120000.00'),
  ('cmxsy3n7j02l9a0vdu9cii6ur', 'cmxsy3n7i02l6a0vd3qi7qj7v', 'cmxsy3kyi002ja0vdyoz9tii9', 1, '1490000.00', '1220000.00'),
  ('cmxsy3n7j02laa0vdfi4bj29f', 'cmxsy3n7i02l6a0vd3qi7qj7v', 'cmxsy3l78004pa0vd5rehyfmb', 1, '2790000.00', '2150000.00'),
  ('cmxsy3n7j02lba0vd2cb4v1at', 'cmxsy3n7i02l6a0vd3qi7qj7v', 'cmxsy3l7q004ta0vdg38dcdqw', 1, '1690000.00', '1250000.00'),
  ('cmxsy3ncj02tka0vddywxdcz0', 'cmxsy3ncj02tja0vddu5po45j', 'cmxsy3kv1001ta0vdhcta9ay0', 1, '10490000.00', '9440000.00'),
  ('cmxsy3ncj02tla0vd27ovr4i1', 'cmxsy3ncj02tja0vddu5po45j', 'cmxsy3kx90029a0vdzakx692y', 1, '5690000.00', '4840000.00'),
  ('cmxsy3ncj02tma0vdwhvvgf4b', 'cmxsy3ncj02tja0vddu5po45j', 'cmxsy3kyq002la0vdvg515pbo', 1, '3390000.00', '2810000.00'),
  ('cmxsy3ncj02tna0vd8ou6lnuv', 'cmxsy3ncj02tja0vddu5po45j', 'cmxsy3l0w0033a0vd4hhb0ijs', 1, '24490000.00', '22040000.00'),
  ('cmxsy3ncj02toa0vda016c2y0', 'cmxsy3ncj02tja0vddu5po45j', 'cmxsy3l29003fa0vd3l5d44bv', 1, '2590000.00', '2180000.00'),
  ('cmxsy3ncj02tpa0vdzmyuq2xt', 'cmxsy3ncj02tja0vddu5po45j', 'cmxsy3l4a003xa0vdlf34zd9r', 1, '3390000.00', '2610000.00'),
  ('cmxsy3ncj02tqa0vdzm8m53mi', 'cmxsy3ncj02tja0vddu5po45j', 'cmxsy3l5y004da0vdqkx3ki84', 1, '2990000.00', '2240000.00'),
  ('cmxsy3ncj02tra0vdb4j8ltkf', 'cmxsy3ncj02tja0vddu5po45j', 'cmxsy3l7z004va0vd2svbxmb5', 1, '2890000.00', '2200000.00'),
  ('cmxsy3nkl0369a0vdd6i43wyu', 'cmxsy3nkj0368a0vdxk50ofwk', 'cmxsy3kt4001fa0vd9ee52u05', 1, '2290000.00', '1990000.00'),
  ('cmxsy3nkl036aa0vdsrtjip0h', 'cmxsy3nkj0368a0vdxk50ofwk', 'cmxsy3kvc001va0vd6goyffk9', 1, '1990000.00', '1650000.00'),
  ('cmxsy3nkl036ba0vdbvlgxek4', 'cmxsy3nkj0368a0vdxk50ofwk', 'cmxsy3kxh002ba0vdd7ciqqwj', 2, '550000.00', '430000.00'),
  ('cmxsy3nkl036ca0vd71ygzmyy', 'cmxsy3nkj0368a0vdxk50ofwk', 'cmxsy3kzf002ra0vd6ilp4y6a', 1, '5290000.00', '4660000.00'),
  ('cmxsy3nkl036da0vdabftv8o4', 'cmxsy3nkj0368a0vdxk50ofwk', 'cmxsy3l1l0039a0vd2zqjdvy8', 1, '1190000.00', '980000.00'),
  ('cmxsy3nkl036ea0vdwqkfzznz', 'cmxsy3nkj0368a0vdxk50ofwk', 'cmxsy3l35003na0vdupgwvaw5', 1, '1090000.00', '800000.00'),
  ('cmxsy3nkl036fa0vdtjmchee1', 'cmxsy3nkj0368a0vdxk50ofwk', 'cmxsy3l4w0043a0vd4rmi4vik', 1, '790000.00', '550000.00'),
  ('cmxsy3nkl036ga0vdxe90qg7v', 'cmxsy3nkj0368a0vdxk50ofwk', 'cmxsy3l6m004ja0vdi6x1ayez', 1, '450000.00', '320000.00'),
  ('cmxsy3nqv03eoa0vddrdpe7kn', 'cmxsy3nqt03ena0vdrtd9q31c', 'cmxsy3kua001na0vdi58693pu', 1, '10890000.00', '9800000.00'),
  ('cmxsy3nqv03epa0vdulbx68jn', 'cmxsy3nqt03ena0vdrtd9q31c', 'cmxsy3kwi0023a0vdvkf2cyz1', 1, '6490000.00', '5580000.00'),
  ('cmxsy3nqv03eqa0vdvpjbrr7r', 'cmxsy3nqt03ena0vdrtd9q31c', 'cmxsy3kz7002pa0vdedzidty5', 1, '6390000.00', '5300000.00'),
  ('cmxsy3nqv03era0vdvjum5pyx', 'cmxsy3nqt03ena0vdrtd9q31c', 'cmxsy3l140035a0vd9sx8d5bz', 1, '32990000.00', '29690000.00'),
  ('cmxsy3nqv03esa0vdlq1wpq6f', 'cmxsy3nqt03ena0vdrtd9q31c', 'cmxsy3l2p003ja0vdx3kck3dz', 1, '4890000.00', '4160000.00'),
  ('cmxsy3nqv03eta0vdp39uzz13', 'cmxsy3nqt03ena0vdrtd9q31c', 'cmxsy3l4a003xa0vdlf34zd9r', 1, '3390000.00', '2610000.00'),
  ('cmxsy3nqv03eua0vdnpbdud2y', 'cmxsy3nqt03ena0vdrtd9q31c', 'cmxsy3l5y004da0vdqkx3ki84', 1, '2990000.00', '2240000.00'),
  ('cmxsy3nqv03eva0vdqf34x1g7', 'cmxsy3nqt03ena0vdrtd9q31c', 'cmxsy3l7z004va0vd2svbxmb5', 1, '2890000.00', '2200000.00');

-- Table `Payment`: 8 rows
INSERT INTO `Payment` (`id`, `orderId`, `txnRef`, `vnpTransactionNo`, `amount`, `bankCode`, `responseCode`, `status`, `checksumValid`, `rawPayload`, `paidAt`, `createdAt`, `updatedAt`) VALUES
  ('cmxsy3lrx00q5a0vd00yjuyue', 'cmxsy3lrv00pwa0vd8jowzqo7', '1784900749000067', 'VNP14000066', '55920000.00', 'NCB', '00', 'SUCCESS', 1, NULL, '2026-07-24 06:54:49.000', '2026-07-24 06:45:49.000', '2026-12-18 05:09:15.259'),
  ('cmxsy3mtw024ea0vdb4lakxuv', 'cmxsy3mtu024ba0vd488bddta', '1791477761000227', 'VNP14000226', '9570000.00', 'BIDV', '00', 'SUCCESS', 1, NULL, '2026-10-08 09:46:41.000', '2026-10-08 09:42:41.000', '2026-12-18 05:09:16.626'),
  ('cmxsy3my6028pa0vdfd8yypgj', 'cmxsy3my4028ma0vd30a846q2', '1791822163000241', NULL, '6180000.00', NULL, NULL, 'SUCCESS', 1, NULL, '2026-10-15 18:22:43.000', '2026-10-12 09:22:43.000', '2026-12-18 05:09:16.780'),
  ('cmxsy3n4r02gwa0vdentukf1i', 'cmxsy3n4p02gna0vd089zoofg', '1793244573000267', NULL, '20980000.00', NULL, NULL, 'SUCCESS', 1, NULL, '2026-11-01 14:29:33.000', '2026-10-28 20:29:33.000', '2026-12-18 05:09:17.017'),
  ('cmxsy3n7k02lca0vdq2znroq3', 'cmxsy3n7i02l6a0vd3qi7qj7v', '1793602223000281', 'VNP14000280', '13550000.00', 'MB', '00', 'SUCCESS', 1, NULL, '2026-11-01 23:58:23.000', '2026-11-01 23:50:23.000', '2026-12-18 05:09:17.118'),
  ('cmxsy3nck02tsa0vd6skusgdp', 'cmxsy3ncj02tja0vddu5po45j', '1794573580000307', NULL, '55920000.00', NULL, NULL, 'SUCCESS', 1, NULL, '2026-11-16 07:39:40.000', '2026-11-13 05:39:40.000', '2026-12-18 05:09:17.299'),
  ('cmxsy3nkm036ha0vdjixw4zyz', 'cmxsy3nkj0368a0vdxk50ofwk', '1796107828000347', 'VNP14000346', '14190000.00', 'TCB', '00', 'SUCCESS', 1, NULL, '2026-12-01 00:00:28.000', '2026-11-30 23:50:28.000', '2026-12-18 05:09:17.587'),
  ('cmxsy3nqv03ewa0vd7tvtuw1w', 'cmxsy3nqt03ena0vdrtd9q31c', '1796965576000374', 'VNP14000373', '70920000.00', 'VCB', '00', 'SUCCESS', 1, NULL, '2026-12-10 22:19:16.000', '2026-12-10 22:06:16.000', '2026-12-18 05:09:17.813');

-- Table `EventLog`: 25 rows
INSERT INTO `EventLog` (`id`, `sessionId`, `userId`, `eventName`, `pagePath`, `productId`, `utmSource`, `utmCampaign`, `deviceType`, `metadata`, `createdAt`) VALUES
  ('cmxsy3o7c04swa0vdquartpkb', 'sess_00217', 'cmxsy3kqz0003a0vdanmxjdn0', 'page_view', '/build-pc', NULL, 'email_remarketing', NULL, 'Mobile', NULL, '2026-07-30 03:32:06.000'),
  ('cmxsy3o7c04sxa0vdvh8ke55k', 'sess_00217', 'cmxsy3kqz0003a0vdanmxjdn0', 'product_view', '/products/msi-pro-z890-p-wifi-lga1851', 'cmxsy3kwq0025a0vdrj33ihiy', 'email_remarketing', NULL, 'Mobile', NULL, '2026-07-30 03:32:51.000'),
  ('cmxsy3o7c04sya0vdy6108s76', 'sess_00217', 'cmxsy3kqz0003a0vdanmxjdn0', 'build_pc_start', '/build-pc', NULL, 'email_remarketing', NULL, 'Mobile', NULL, '2026-07-30 03:34:06.000'),
  ('cmxsy3o7c04sza0vdh6zirrpk', 'sess_00217', 'cmxsy3kqz0003a0vdanmxjdn0', 'build_pc_complete', '/build-pc', NULL, 'email_remarketing', NULL, 'Mobile', NULL, '2026-07-30 03:36:26.000'),
  ('cmxsy3o7c04t0a0vdh030kfuq', 'sess_00217', 'cmxsy3kqz0003a0vdanmxjdn0', 'add_to_cart', '/cart', 'cmxsy3kwq0025a0vdrj33ihiy', 'email_remarketing', NULL, 'Mobile', NULL, '2026-07-30 03:37:46.000'),
  ('cmxsy3o7c04t1a0vdbdtsfblc', 'sess_00217', 'cmxsy3kqz0003a0vdanmxjdn0', 'begin_checkout', '/checkout', NULL, 'email_remarketing', NULL, 'Mobile', NULL, '2026-07-30 03:39:06.000'),
  ('cmxsy3o7c04t2a0vdw0s3wgpt', 'sess_00217', 'cmxsy3kqz0003a0vdanmxjdn0', 'purchase', '/checkout', NULL, 'email_remarketing', NULL, 'Mobile', NULL, '2026-07-30 03:41:26.000'),
  ('cmxsy3o7c04zwa0vdstll636g', 'sess_00253', NULL, 'page_view', '/', NULL, 'seo_organic', NULL, 'Mobile', NULL, '2026-08-05 22:13:24.000'),
  ('cmxsy3o7c04zxa0vdie1gxolm', 'sess_00253', NULL, 'product_view', '/products/id-cooling-frostflow-x-240-lite', 'cmxsy3l7i004ra0vd142j8lrt', 'seo_organic', NULL, 'Mobile', NULL, '2026-08-05 22:14:09.000'),
  ('cmxsy3o7c04zya0vdnsodlt33', 'sess_00253', NULL, 'build_pc_start', '/build-pc', NULL, 'seo_organic', NULL, 'Mobile', NULL, '2026-08-05 22:15:24.000'),
  ('cmxsy3o7c04zza0vd6hspab8n', 'sess_00253', NULL, 'build_pc_complete', '/build-pc', NULL, 'seo_organic', NULL, 'Mobile', NULL, '2026-08-05 22:17:44.000'),
  ('cmxsy3o7c0500a0vdv1l2x6lw', 'sess_00253', NULL, 'add_to_cart', '/cart', 'cmxsy3l7i004ra0vd142j8lrt', 'seo_organic', NULL, 'Mobile', NULL, '2026-08-05 22:19:04.000'),
  ('cmxsy3o7c0501a0vdw2zjv7ez', 'sess_00253', NULL, 'begin_checkout', '/checkout', NULL, 'seo_organic', NULL, 'Mobile', NULL, '2026-08-05 22:20:24.000'),
  ('cmxsy3o7c0502a0vdiz3mkuss', 'sess_00253', NULL, 'purchase', '/checkout', NULL, 'seo_organic', NULL, 'Mobile', NULL, '2026-08-05 22:22:44.000'),
  ('cmxsy3obr056wa0vdc2olne3r', 'sess_00289', 'cmxsy3kqz0003a0vdanmxjdn0', 'page_view', '/', NULL, 'social_ads', NULL, 'Mobile', NULL, '2026-08-10 18:38:57.000'),
  ('cmxsy3obr056xa0vdb9qujibu', 'sess_00289', 'cmxsy3kqz0003a0vdanmxjdn0', 'product_view', '/products/msi-mag-a650bn-650w-bronze', 'cmxsy3l3b003pa0vdaerl1dsr', 'social_ads', NULL, 'Mobile', NULL, '2026-08-10 18:39:42.000'),
  ('cmxsy3obr056ya0vdzx58dvly', 'sess_00289', 'cmxsy3kqz0003a0vdanmxjdn0', 'build_pc_start', '/build-pc', NULL, 'social_ads', NULL, 'Mobile', NULL, '2026-08-10 18:40:57.000'),
  ('cmxsy3obr056za0vdltj4lswk', 'sess_00289', 'cmxsy3kqz0003a0vdanmxjdn0', 'build_pc_complete', '/build-pc', NULL, 'social_ads', NULL, 'Mobile', NULL, '2026-08-10 18:43:17.000'),
  ('cmxsy3obr0570a0vdn9u70rfm', 'sess_00289', 'cmxsy3kqz0003a0vdanmxjdn0', 'add_to_cart', '/cart', 'cmxsy3l3b003pa0vdaerl1dsr', 'social_ads', NULL, 'Mobile', NULL, '2026-08-10 18:44:37.000'),
  ('cmxsy3obr0571a0vdxix8okdx', 'sess_00289', 'cmxsy3kqz0003a0vdanmxjdn0', 'begin_checkout', '/checkout', NULL, 'social_ads', NULL, 'Mobile', NULL, '2026-08-10 18:45:57.000'),
  ('cmxsy3obr0572a0vd0y1al4kg', 'sess_00289', 'cmxsy3kqz0003a0vdanmxjdn0', 'purchase', '/checkout', NULL, 'social_ads', NULL, 'Mobile', NULL, '2026-08-10 18:48:17.000'),
  ('cmxsy3okk07e1a0vdha7l8kkn', 'sess_01296', 'cmxsy3kqz0003a0vdanmxjdn0', 'page_view', '/build-pc', NULL, 'user_share', NULL, 'Desktop', NULL, '2026-12-04 08:55:55.000'),
  ('cmxsy3okk07ewa0vdbl3cct9h', 'sess_01327', 'cmxsy3kqz0003a0vdanmxjdn0', 'page_view', '/products', NULL, 'direct', NULL, 'Mobile', NULL, '2026-12-07 07:46:47.000'),
  ('cmxsy3okl07fra0vdc19809kj', 'sess_01358', 'cmxsy3kqz0003a0vdanmxjdn0', 'page_view', '/products', NULL, 'social_ads', NULL, 'Desktop', NULL, '2026-12-10 07:34:26.000'),
  ('cmxsy3okl07gma0vd631wssz5', 'sess_01389', NULL, 'page_view', '/build-pc', NULL, 'direct', NULL, 'Desktop', NULL, '2026-12-11 22:32:16.000');

-- Table `SecurityLog`: 6 rows
INSERT INTO `SecurityLog` (`id`, `userId`, `eventType`, `severity`, `ipAddress`, `userAgent`, `details`, `createdAt`) VALUES
  ('cmxsy3omi07jua0vdiwt2x696', NULL, 'INVALID_PAYMENT_CHECKSUM', 'CRITICAL', '113.160.128.54', 'curl/8.9.1', '{"reason":"vnp_SecureHash mismatch","gateway":"VNPAY"}', '2026-10-21 09:45:43.000'),
  ('cmxsy3omi07k3a0vdkz2xk2h0', NULL, 'LOGIN_FAILED', 'MEDIUM', '42.114.205.77', 'curl/8.9.1', '{"reason":"INVALID_PASSWORD","attemptCount":2}', '2026-11-07 07:27:02.000'),
  ('cmxsy3omi07k8a0vdsy649j37', 'cmxsy3kqz0007a0vdj6lq64nr', 'VALIDATION_ERROR', 'LOW', '171.244.89.11', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0', '{"field":"payload","endpoint":"/api/products"}', '2026-11-12 01:52:53.000'),
  ('cmxsy3omi07kha0vdw8r2w7wl', 'cmxsy3kqz0003a0vdanmxjdn0', 'INVALID_PAYMENT_CHECKSUM', 'CRITICAL', '42.114.205.77', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0', '{"reason":"vnp_SecureHash mismatch","gateway":"VNPAY"}', '2026-12-01 06:10:25.000'),
  ('cmxsy3omi07kla0vdhw2jz31b', 'cmxsy3kqz0003a0vdanmxjdn0', 'LOGIN_FAILED', 'MEDIUM', '27.72.104.33', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0', '{"reason":"INVALID_PASSWORD","attemptCount":3}', '2026-12-09 00:32:37.000'),
  ('cmxsy3omi07kqa0vdcf15b8nx', 'cmxsy3kqz0003a0vdanmxjdn0', 'RATE_LIMIT_EXCEEDED', 'HIGH', '171.244.89.11', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0', '{"limit":30,"endpoint":"/api/build-pc"}', '2026-12-13 08:07:23.000');

SET FOREIGN_KEY_CHECKS = 1;
