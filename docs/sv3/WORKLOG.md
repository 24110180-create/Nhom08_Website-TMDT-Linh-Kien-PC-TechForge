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