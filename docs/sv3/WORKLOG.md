# WORKLOG – SV3: Data & BI Dashboard

## 1. Thông tin chung

- **Dự án:** TechForge PC – Website TMĐT linh kiện PC và thiết bị công nghệ tích hợp công cụ Build PC tự động.
- **Vai trò:** SV3 – Data & BI Dashboard.
- **Nhánh làm việc:** `feat/sv3-data-bi`.
- **Công cụ:** Visual Studio Code, Git, MySQL Workbench, Node.js, ChatGPT.

## 2. Nhật ký thực hiện

### Ngày 29/12/2026 – Hạng mục 1: Quản lý sản phẩm

#### Công việc thực hiện

- Thiết lập môi trường phát triển local, cài đặt thư viện và cấu hình kết nối MySQL.
- Khởi tạo cơ sở dữ liệu từ tập tin SQL của nhóm.
- Rà soát kiến trúc, mã nguồn, cơ sở dữ liệu và Dashboard hiện có.
- Xây dựng API quản lý sản phẩm dành cho ADMIN và STAFF.
- Triển khai chức năng xem danh sách, tìm kiếm, lọc và phân trang sản phẩm.
- Xây dựng chức năng thêm, xem chi tiết và cập nhật sản phẩm.
- Triển khai cơ chế ngừng bán bằng Soft Delete và hỗ trợ kích hoạt lại sản phẩm.
- Xây dựng giao diện quản lý sản phẩm và biểu mẫu nhập thông tin linh kiện.
- Bổ sung kiểm tra dữ liệu đầu vào ở cả frontend và backend.
- Áp dụng cơ chế xác thực, phân quyền RBAC và ghi nhật ký truy cập trái quyền.
- Thực hiện kiểm thử chức năng, phân quyền và đối chiếu dữ liệu bằng MySQL Workbench.
- Dọn dữ liệu sản phẩm thử nghiệm sau khi kiểm thử.

#### Các tập tin triển khai

| Tập tin | Nội dung |
|---|---|
| `src/lib/admin-products.ts` | Schema kiểm tra dữ liệu đầu vào |
| `src/app/api/admin/products/route.ts` | API danh sách và tạo sản phẩm |
| `src/app/api/admin/products/[id]/route.ts` | API chi tiết, cập nhật và xóa mềm |
| `src/app/admin/products/page.tsx` | Trang quản lý sản phẩm |
| `src/components/admin/products/product-management-client.tsx` | Giao diện bảng và thao tác quản lý |
| `src/components/admin/products/product-form-dialog.tsx` | Biểu mẫu thêm và chỉnh sửa sản phẩm |

#### Kết quả đạt được

- Hoàn thành triển khai chức năng quản lý sản phẩm.
- Hỗ trợ quản lý giá vốn, giá bán, tồn kho và thông số kỹ thuật linh kiện.
- Không xóa vật lý sản phẩm thông qua API quản trị, giúp bảo toàn dữ liệu lịch sử.
- Phân quyền quản lý sản phẩm cho ADMIN và STAFF.
- Từ chối yêu cầu truy cập trái quyền của CUSTOMER và người dùng chưa đăng nhập.
- Không thay đổi cấu trúc cơ sở dữ liệu hiện có.

#### Thông tin commit

- Commit ID: `257192f`
- Commit message: `feat(sv3): implement admin product management with RBAC and validation`
- Branch: `feat/sv3-data-bi`
- Trạng thái: Đã commit local, chưa push hoặc merge tại thời điểm ghi nhật ký.

#### Minh chứng

- Ảnh 01–10: Thiết lập môi trường và khảo sát hệ thống ban đầu.
- Ảnh 11–16: Kiểm thử API quản lý sản phẩm.
- Ảnh 17–29: Kiểm thử giao diện và validation.
- Ảnh 30–38: Kiểm thử backend và phân quyền.
- Ảnh 39–40: Đối chiếu cơ sở dữ liệu và nhật ký bảo mật.
- Ảnh 41: Commit mã nguồn.

#### Sử dụng AI

Sử dụng ChatGPT để tham khảo giải pháp, hỗ trợ xây dựng mã nguồn, phân tích lỗi và hướng dẫn kiểm thử. Sinh viên trực tiếp triển khai mã nguồn trong môi trường phát triển, thực hiện các thao tác kiểm thử, đối chiếu dữ liệu và quản lý phiên bản bằng Git.

#### Công việc tiếp theo

- Xây dựng chức năng quản lý đơn hàng.
- Hoàn thiện phân tích Market Basket.
- Rà soát công thức tính doanh thu và biên lợi nhuận.
- Hoàn thiện phân tích tỷ lệ chuyển đổi Build PC.
- Cải thiện giao diện Dashboard.
- Kiểm thử tích hợp và hoàn thiện tài liệu bàn giao.


## Giai đoạn 2 – Quản lý đơn hàng (Order Management)

- Thời gian thực hiện: 29/12/2026 – 30/12/2026.
- Nhánh phát triển: `feat/sv3-data-bi`.
- Người thực hiện: SV3 – Data & BI Dashboard.

### 1. Công việc đã thực hiện

- Xây dựng API danh sách và chi tiết đơn hàng.
- Hỗ trợ tìm kiếm, phân trang, sắp xếp và lọc đơn hàng theo trạng thái, phương thức thanh toán, trạng thái thanh toán và nguồn Build PC.
- Xây dựng giao diện quản lý đơn hàng dành cho ADMIN và STAFF.
- Hiển thị thông tin khách hàng, sản phẩm, lịch sử thanh toán và nguồn đơn hàng.
- Tính doanh thu, giá vốn, lợi nhuận gộp và tỷ suất lợi nhuận dựa trên dữ liệu OrderItem.
- Giới hạn quyền xem thông tin giá vốn và lợi nhuận trong chi tiết đơn hàng cho ADMIN.
- Xây dựng quy trình chuyển trạng thái đơn hàng hợp lệ.
- Kiểm tra điều kiện thanh toán đối với VNPAY và INSTALLMENT.
- Bổ sung kiểm tra RBAC, CSRF và xác thực dữ liệu đầu vào.

### 2. Các file mã nguồn được xây dựng

| STT | File | Chức năng |
|---|---|---|
| 1 | `src/lib/admin-orders.ts` | Validation và quy tắc chuyển trạng thái |
| 2 | `src/app/api/admin/orders/route.ts` | API danh sách đơn hàng |
| 3 | `src/app/api/admin/orders/[id]/route.ts` | API chi tiết và cập nhật trạng thái |
| 4 | `src/app/admin/orders/page.tsx` | Trang quản lý đơn hàng |
| 5 | `src/components/admin/orders/order-management-client.tsx` | Giao diện danh sách và bộ lọc |
| 6 | `src/components/admin/orders/order-detail-dialog.tsx` | Giao diện chi tiết đơn hàng |

### 3. Lỗi phát hiện và khắc phục

- Phát hiện API quản lý đơn hàng chưa chặn đúng tài khoản CUSTOMER do kiểm tra sai kiểu dữ liệu trả về của hàm requireRoleWithAudit.
- Thay thế điều kiện instanceof Response bằng kiểm tra auth.errorResponse.
- Rà soát 10 vị trí sử dụng requireRoleWithAudit trong mã nguồn.
- Thực hiện kiểm thử hồi quy đối với ADMIN, STAFF, CUSTOMER và Guest.
- Kiểm tra nhật ký truy cập trái quyền trong SecurityLog.
- Khắc phục lỗi đọc cấu trúc JSON trả về khi hiển thị chi tiết đơn hàng.

### 4. Kiểm thử và kết quả

- Kiểm thử API danh sách, tìm kiếm, lọc và phân trang.
- Đối chiếu dữ liệu tài chính với MySQL.
- Kiểm thử chuyển trạng thái hợp lệ và không hợp lệ.
- Kiểm thử điều kiện thanh toán bằng dữ liệu giả lập.
- Kiểm thử giao diện danh sách và chi tiết đơn hàng.
- Kiểm thử phân quyền và nhật ký bảo mật.
- Dọn hai đơn hàng và bản ghi thanh toán giả lập sau kiểm thử.
- Khôi phục số lượng dữ liệu mẫu: 30 Order, 177 OrderItem, 30 Payment và 64 Product.
- Đã thực hiện kiểm tra TypeScript và ESLint.

### 5. Minh chứng

Ảnh minh chứng được lưu tại `docs/sv3/images/`, từ ảnh số 42 đến ảnh số 86, bao gồm ảnh phát hiện và khắc phục lỗi RBAC.

### 6. Giới hạn hiện tại

- Chưa hỗ trợ hủy đơn hàng, hoàn tiền và hoàn trả tồn kho do cần thống nhất nghiệp vụ với nhóm.
- Điều kiện thanh toán được kiểm thử bằng dữ liệu giả lập, chưa xác nhận giao dịch VNPAY thực tế.
- Bộ lọc trạng thái thanh toán dựa trên các bản ghi thanh toán liên quan, trong khi danh sách hiển thị trạng thái thanh toán mới nhất.
- Chưa thực hiện kiểm thử tải lớn và kiểm thử đồng thời chuyên sâu.

### 7. Công việc tiếp theo

- Phát triển và hoàn thiện Market Basket Analysis.
- Phân tích các cặp linh kiện thường được mua cùng nhau.
- Cải thiện biểu đồ mạng và kiểm chứng kết quả bằng dữ liệu MySQL.
