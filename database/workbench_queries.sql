-- =============================================================================
-- TechForge PC - Các câu truy vấn nhanh cho MySQL Workbench
-- Bôi đen từng câu lệnh rồi bấm Ctrl+Shift+Enter (hoặc biểu tượng tia sét I)
-- =============================================================================

USE `techforge_pc`;

-- 1. Kiểm tra số lượng bản ghi của toàn bộ 12 bảng (dùng kiểm tra sau khi seed)
SELECT 'User' AS bang, COUNT(*) AS so_dong FROM `User`
UNION ALL SELECT 'Category', COUNT(*) FROM `Category`
UNION ALL SELECT 'Product', COUNT(*) FROM `Product`
UNION ALL SELECT 'ProductSpec', COUNT(*) FROM `ProductSpec`
UNION ALL SELECT 'PcBuild', COUNT(*) FROM `PcBuild`
UNION ALL SELECT 'PcBuildItem', COUNT(*) FROM `PcBuildItem`
UNION ALL SELECT 'Quotation', COUNT(*) FROM `Quotation`
UNION ALL SELECT 'Order', COUNT(*) FROM `Order`
UNION ALL SELECT 'OrderItem', COUNT(*) FROM `OrderItem`
UNION ALL SELECT 'Payment', COUNT(*) FROM `Payment`
UNION ALL SELECT 'EventLog', COUNT(*) FROM `EventLog`
UNION ALL SELECT 'SecurityLog', COUNT(*) FROM `SecurityLog`;

-- 2. Xem danh sách sản phẩm kèm thông số kỹ thuật (dùng View có sẵn)
SELECT * FROM `v_products` ORDER BY `category`, `salePrice`;

-- 3. Xem danh sách đơn hàng & trạng thái thanh toán VNPay/COD
SELECT * FROM `v_orders` ORDER BY `createdAt` DESC;

-- 4. Xem doanh thu, giá vốn & lợi nhuận gộp theo từng danh mục linh kiện
SELECT * FROM `v_category_revenue` ORDER BY `revenue` DESC;

-- 5. Xem thống kê phễu chuyển đổi & hiệu quả nguồn UTM
SELECT * FROM `v_funnel_summary`;

SELECT
    COALESCE(`utmSource`, 'direct') AS `utmSource`,
    COUNT(*) AS `orders`,
    SUM(`totalAmount`) AS `revenue`
FROM `Order`
WHERE `status` <> 'CANCELLED'
GROUP BY `utmSource`
ORDER BY `revenue` DESC;

-- 6. Xem nhật ký cảnh báo bảo mật gần nhất
SELECT `eventType`, `severity`, `ipAddress`, `details`, `createdAt`
FROM `SecurityLog`
ORDER BY `createdAt` DESC
LIMIT 20;
