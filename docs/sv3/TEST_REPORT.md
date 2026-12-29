# BÁO CÁO KIỂM THỬ – SV3: DATA & BI DASHBOARD

## 1. Thông tin chung

- **Dự án:** TechForge PC.
- **Phạm vi:** Các chức năng thuộc nhiệm vụ SV3.
- **Nhánh kiểm thử:** `feat/sv3-data-bi`.
- **Môi trường:** Localhost, Next.js, MySQL, MySQL Workbench.
- **Phương pháp:** Kiểm thử thủ công giao diện, API, phân quyền và đối chiếu cơ sở dữ liệu.

## 2. Hạng mục 1 – Quản lý sản phẩm

- **Ngày kiểm thử:** 29/12/2026.
- **Commit:** `257192f`.

### 2.1. Kiểm thử API

| Mã | Nội dung kiểm thử | Kết quả mong đợi | Kết quả | Ảnh |
|---|---|---|---|---|
| P01 | Lọc danh mục và phân trang | Trả về đúng danh mục, số lượng và thông tin phân trang | PASS | 11 |
| P02 | Tìm kiếm sản phẩm | Trả về sản phẩm phù hợp từ khóa | PASS | 12 |
| P03 | Tạo sản phẩm | HTTP 201, lưu sản phẩm mới | PASS | 13 |
| P04 | Xem chi tiết | HTTP 200, trả về thông tin sản phẩm | PASS | 14 |
| P05 | Cập nhật sản phẩm | Lưu đúng thông tin thay đổi | PASS | 15 |
| P06 | Xóa mềm sản phẩm | isActive = false, dữ liệu vẫn tồn tại | PASS | 16 |

### 2.2. Kiểm thử giao diện

| Mã | Nội dung kiểm thử | Kết quả mong đợi | Kết quả | Ảnh |
|---|---|---|---|---|
| P07 | Tìm kiếm theo SKU | Hiển thị đúng sản phẩm | PASS | 17 |
| P08 | Lọc danh mục | Hiển thị đúng danh mục | PASS | 18 |
| P09 | Lọc kết hợp | Áp dụng đồng thời danh mục và trạng thái | PASS | 19 |
| P10 | Phân trang | Chuyển trang và hiển thị dữ liệu tương ứng | PASS | 20 |
| P11 | Thêm sản phẩm | Tạo thành công từ biểu mẫu | PASS | 21–22 |
| P12 | Chỉnh sửa sản phẩm | Hiển thị thông tin đã cập nhật | PASS | 23–24 |
| P13 | Kích hoạt sản phẩm | Chuyển sang trạng thái đang bán | PASS | 25 |
| P14 | Ngừng bán sản phẩm | Chuyển sang trạng thái ngừng bán | PASS | 26 |

### 2.3. Kiểm thử validation

| Mã | Nội dung kiểm thử | Kết quả mong đợi | Kết quả | Ảnh |
|---|---|---|---|---|
| P15 | Trùng SKU | HTTP 409, từ chối tạo sản phẩm | PASS | 27 |
| P16 | Giá bán âm | Frontend từ chối dữ liệu | PASS | 28 |
| P17 | Tồn kho âm | Frontend từ chối dữ liệu | PASS | 29 |
| P18 | Gửi dữ liệu sai trực tiếp đến API | HTTP 400, VALIDATION_ERROR | PASS | 30 |

### 2.4. Kiểm thử phân quyền RBAC

| Mã | Nội dung kiểm thử | Kết quả mong đợi | Kết quả | Ảnh |
|---|---|---|---|---|
| P19 | STAFF truy cập quản lý sản phẩm | Cho phép truy cập | PASS | 31 |
| P20 | STAFF cập nhật sản phẩm | Cập nhật thành công | PASS | 32 |
| P21 | STAFF truy cập Dashboard | HTTP 403 | PASS | 33 |
| P22 | STAFF truy cập API Analytics | HTTP 403 | PASS | 34 |
| P23 | CUSTOMER truy cập trang quản lý | HTTP 403 | PASS | 35 |
| P24 | CUSTOMER truy cập API quản lý | HTTP 403 | PASS | 36 |
| P25 | CUSTOMER gửi yêu cầu tạo sản phẩm | HTTP 403 | PASS | 37 |
| P26 | Người dùng chưa đăng nhập truy cập API | HTTP 401 | PASS | 38 |

### 2.5. Kiểm thử cơ sở dữ liệu và nhật ký

| Mã | Nội dung kiểm thử | Kết quả mong đợi | Kết quả | Ảnh |
|---|---|---|---|---|
| P27 | Đối chiếu dữ liệu sản phẩm | Dữ liệu MySQL khớp với thao tác CRUD | PASS | 39 |
| P28 | Kiểm tra SecurityLog | Ghi nhận UNAUTHORIZED_RBAC_ACCESS | PASS | 40 |

### 2.6. Tổng hợp kết quả

| Nhóm kiểm thử | Tổng số | PASS | FAIL |
|---|---:|---:|---:|
| API | 6 | 6 | 0 |
| Giao diện | 8 | 8 | 0 |
| Validation | 4 | 4 | 0 |
| Phân quyền RBAC | 8 | 8 | 0 |
| Cơ sở dữ liệu và nhật ký | 2 | 2 | 0 |
| **Tổng cộng** | **28** | **28** | **0** |

Kết quả trên được tổng hợp từ các bài kiểm thử thủ công do sinh viên thực hiện và xác nhận trên môi trường local.

### 2.7. Dọn dữ liệu kiểm thử

- Xóa hai sản phẩm thử nghiệm sau khi xác nhận không có liên kết với đơn hàng và cấu hình Build PC.
- Khôi phục số lượng sản phẩm về 64.
- Giữ lại nhật ký bảo mật phục vụ kiểm thử Dashboard.

### 2.8. Hạn chế và công việc tiếp theo

- Chưa thực hiện kiểm thử tải và kiểm thử đồng thời chuyên sâu.
- Cần bổ sung kiểm thử tự động cho các API quản trị.
- Cần kiểm thử tích hợp toàn hệ thống trước khi bàn giao.
- Kết quả kiểm tra lint, typecheck và build sẽ được tổng hợp cùng đợt kiểm thử cuối.

## 3. Hạng mục 2 – Quản lý đơn hàng

Chưa triển khai.

## 4. Hạng mục 3 – Market Basket Analysis

Chưa hoàn thiện.

## 5. Hạng mục 4 – Phân tích biên lợi nhuận

Chưa hoàn thiện.

## 6. Hạng mục 5 – Phân tích tỷ lệ chuyển đổi Build PC

Chưa hoàn thiện.

## 7. Hạng mục 6 – Dashboard

Chưa hoàn thiện.

## 8. Kiểm thử tích hợp toàn hệ thống

Sẽ cập nhật sau khi hoàn thành các hạng mục triển khai.