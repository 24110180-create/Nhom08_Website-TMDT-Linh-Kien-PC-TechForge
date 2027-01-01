-- =============================================================================
-- TechForge PC - Các câu truy vấn nhanh cho MySQL Workbench
-- Bôi đen từng câu lệnh rồi bấm Ctrl+Shift+Enter (hoặc biểu tượng tia sét I)
-- =============================================================================

USE `techforge_pc`;

-- 1. Kiểm tra số lượng bản ghi của toàn bộ 12 bảng kèm tên Tiếng Việt (dùng kiểm tra sau khi seed)
SELECT 'User' AS bang_goc, '1. Tài khoản người dùng (Khách / Nhân viên / Admin)' AS ten_tieng_viet, COUNT(*) AS so_dong FROM `User`
UNION ALL SELECT 'Category', '2. Danh mục 8 nhóm linh kiện PC', COUNT(*) FROM `Category`
UNION ALL SELECT 'Product', '3. Sản phẩm linh kiện PC', COUNT(*) FROM `Product`
UNION ALL SELECT 'ProductSpec', '4. Thông số kỹ thuật phần cứng', COUNT(*) FROM `ProductSpec`
UNION ALL SELECT 'PcBuild', '5. Cấu hình Build PC & mã chia sẻ', COUNT(*) FROM `PcBuild`
UNION ALL SELECT 'PcBuildItem', '6. Chi tiết linh kiện trong cấu hình Build PC', COUNT(*) FROM `PcBuildItem`
UNION ALL SELECT 'Quotation', '7. Báo giá PDF ký số RSA & mã QR', COUNT(*) FROM `Quotation`
UNION ALL SELECT 'Order', '8. Đơn đặt hàng của khách', COUNT(*) FROM `Order`
UNION ALL SELECT 'OrderItem', '9. Chi tiết sản phẩm trong đơn hàng', COUNT(*) FROM `OrderItem`
UNION ALL SELECT 'Payment', '10. Giao dịch thanh toán (VNPay / COD / Trả góp)', COUNT(*) FROM `Payment`
UNION ALL SELECT 'EventLog', '11. Nhật ký hành vi người dùng & phễu UTM', COUNT(*) FROM `EventLog`
UNION ALL SELECT 'SecurityLog', '12. Nhật ký cảnh báo an toàn & bảo mật', COUNT(*) FROM `SecurityLog`;

-- 2. Xem danh sách sản phẩm kèm thông số kỹ thuật (từ bảng Product + Category + ProductSpec qua View v_products)
SELECT * FROM `v_products` ORDER BY `category`, `salePrice`;

-- 3. Xem danh sách đơn hàng & trạng thái thanh toán VNPay/COD (từ bảng Order + Payment qua View v_orders)
SELECT * FROM `v_orders` ORDER BY `createdAt` DESC;

-- 4. Xem doanh thu, giá vốn & lợi nhuận gộp theo từng danh mục linh kiện (qua View v_category_revenue)
SELECT * FROM `v_category_revenue` ORDER BY `revenue` DESC;

-- 5. Xem thống kê phễu chuyển đổi (EventLog) & hiệu quả doanh thu theo nguồn UTM (Order)
SELECT * FROM `v_funnel_summary`;

SELECT
    COALESCE(`utmSource`, 'direct') AS `kenh_utm`,
    COUNT(*) AS `so_don_hang`,
    SUM(`totalAmount`) AS `tong_doanh_thu`
FROM `Order`
WHERE `status` <> 'CANCELLED'
GROUP BY `utmSource`
ORDER BY `tong_doanh_thu` DESC;

-- 6. Xem nhật ký cảnh báo bảo mật gần nhất (bảng SecurityLog)
SELECT
    `eventType` AS `loai_su_kien`,
    `severity` AS `muc_do`,
    `ipAddress` AS `dia_chi_ip`,
    `details` AS `chi_tiet`,
    `createdAt` AS `thoi_gian`
FROM `SecurityLog`
ORDER BY `createdAt` DESC
LIMIT 20;
