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


## Giai đoạn 2 – Kiểm thử chức năng quản lý đơn hàng

### 1. Môi trường kiểm thử

- Nhánh: `feat/sv3-data-bi`.
- Thời gian: 29/12/2026 – 30/12/2026.
- Môi trường: Next.js, MySQL, localhost:3000.
- Công cụ: trình duyệt, Developer Tools, MySQL Workbench và VS Code.
- Phương pháp: kiểm thử thủ công, đối chiếu cơ sở dữ liệu và kiểm thử hồi quy.

### 2. Kiểm thử API quản lý đơn hàng

| ID | Nội dung kiểm thử | Kết quả mong đợi | Kết quả |
|---|---|---|---|
| ORD-01 | Danh sách và phân trang | Trả về dữ liệu đúng phân trang | PASS |
| ORD-02 | Lọc trạng thái | Đúng trạng thái được chọn | PASS |
| ORD-03 | Lọc kết hợp | Đáp ứng các điều kiện lọc | PASS |
| ORD-04 | Tìm kiếm mã đơn hàng | Trả về đơn hàng phù hợp | PASS |
| ORD-05 | Chi tiết đơn hàng | Hiển thị đầy đủ dữ liệu liên quan | PASS |
| ORD-06 | Đối chiếu tài chính MySQL | Số liệu API khớp truy vấn SQL | PASS |
| ORD-07 | Đơn hàng không tồn tại | HTTP 404 | PASS |
| ORD-08 | Chuyển trạng thái hợp lệ | HTTP 200 | PASS |
| ORD-09 | Chuyển trạng thái không hợp lệ | HTTP 409 | PASS |
| ORD-10 | Trạng thái đầu vào không hợp lệ | HTTP 400 | PASS |
| ORD-11 | Cập nhật cùng trạng thái | Không thay đổi dữ liệu | PASS |
| ORD-12 | VNPAY chưa thanh toán | Từ chối xác nhận đơn hàng | PASS |
| ORD-13 | VNPAY đã thanh toán giả lập | Cho phép xác nhận đơn hàng | PASS |
| ORD-14 | Quy trình chuyển trạng thái | Thực hiện đúng trình tự | PASS |
| ORD-15 | Bảo vệ trạng thái cuối | Không cho chuyển ngược trạng thái | PASS |
| ORD-16 | Đối chiếu trạng thái MySQL | Dữ liệu được cập nhật chính xác | PASS |

Minh chứng: ảnh 42–57.

### 3. Kiểm thử giao diện

| ID | Nội dung kiểm thử | Kết quả mong đợi | Kết quả |
|---|---|---|---|
| UI-01 | Hiển thị danh sách | Danh sách đơn hàng hiển thị đúng | PASS |
| UI-02 | Tìm kiếm | Trả về đơn hàng phù hợp | PASS |
| UI-03 | Lọc trạng thái | Hiển thị đúng trạng thái | PASS |
| UI-04 | Lọc kết hợp | Đáp ứng các điều kiện lọc | PASS |
| UI-05 | Sắp xếp tổng tiền | Đúng thứ tự tăng hoặc giảm | PASS |
| UI-06 | Phân trang | Điều hướng trang chính xác | PASS |
| UI-07 | Không có kết quả | Hiển thị trạng thái rỗng | PASS |
| UI-08 | Chi tiết đơn hàng | Hiển thị thông tin liên quan | PASS |
| UI-09 | Tài chính và thanh toán | Hiển thị dữ liệu cho ADMIN | PASS |
| UI-10 | Cập nhật trạng thái | Cập nhật giao diện và dữ liệu | PASS |
| UI-11 | Đơn hàng đã hoàn thành | Không cho chuyển trạng thái | PASS |

Minh chứng: ảnh 58–68.

### 4. Kiểm thử phân quyền và bảo mật

| ID | Nội dung kiểm thử | Kết quả mong đợi | Kết quả |
|---|---|---|---|
| SEC-01 | STAFF truy cập danh sách | Cho phép truy cập | PASS |
| SEC-02 | STAFF xem chi tiết trên UI | Ẩn giá vốn và lợi nhuận | PASS |
| SEC-03 | STAFF xem API chi tiết | Không trả về tổng giá vốn và lợi nhuận | PASS |
| SEC-04 | STAFF cập nhật trạng thái | Cho phép thao tác hợp lệ | PASS |
| SEC-05 | CUSTOMER truy cập trang quản trị | Từ chối truy cập | PASS |
| SEC-06 | CUSTOMER gọi API danh sách | HTTP 403 | PASS sau sửa lỗi |
| SEC-07 | CUSTOMER gọi API chi tiết | HTTP 403 | PASS sau sửa lỗi |
| SEC-08 | CUSTOMER gọi API cập nhật | HTTP 403 | PASS sau sửa lỗi |
| SEC-09 | Guest gọi API danh sách | HTTP 401 | PASS |
| SEC-10 | Guest gọi API chi tiết | HTTP 401 | PASS |
| SEC-11 | Guest gọi API sản phẩm | HTTP 401 | PASS |
| SEC-12 | CUSTOMER gọi API sản phẩm | HTTP 403 | PASS |
| SEC-13 | Kiểm thử hồi quy STAFF | HTTP 200 | PASS |
| SEC-14 | Kiểm thử hồi quy ADMIN | HTTP 200 | PASS |
| SEC-15 | Kiểm tra SecurityLog | Ghi nhận truy cập trái quyền | PASS |

Minh chứng: ảnh 69–83.

### 5. Lỗi phát hiện trong quá trình kiểm thử

#### BUG-01: API chưa chặn đúng truy cập trái quyền

- Mức độ: nghiêm trọng.
- Hiện tượng: CUSTOMER có thể truy cập API danh sách đơn hàng.
- Nguyên nhân: kiểm tra sai kiểu dữ liệu trả về của requireRoleWithAudit bằng instanceof Response.
- Khắc phục: kiểm tra auth.errorResponse và trả về phản hồi lỗi tương ứng.
- Rà soát: 10 vị trí sử dụng requireRoleWithAudit đều xử lý đúng errorResponse sau khi kiểm tra.
- Kết quả: kiểm thử hồi quy CUSTOMER, Guest, STAFF và ADMIN đạt theo xác nhận thực hiện.
- Trạng thái: đã khắc phục.
- Minh chứng: ảnh 74a và các ảnh kiểm thử hồi quy liên quan.

#### BUG-02: Lỗi hiển thị chi tiết đơn hàng

- Hiện tượng: giao diện không đọc được danh sách sản phẩm trong đơn hàng.
- Nguyên nhân: truy cập sai cấp dữ liệu JSON trả về từ API.
- Khắc phục: sử dụng result.data.order thay cho result.data.
- Kết quả: giao diện chi tiết hoạt động sau khi sửa.
- Trạng thái: đã khắc phục.

### 6. Kiểm tra dữ liệu và mã nguồn

| ID | Nội dung kiểm tra | Kết quả |
|---|---|---|
| SYS-01 | Xác nhận dữ liệu giả lập trước khi xóa | PASS |
| SYS-02 | Dọn dữ liệu và kiểm tra số lượng bản ghi | PASS |
| SYS-03 | Kiểm tra TypeScript | Đã thực hiện |
| SYS-04 | Kiểm tra ESLint | Đã thực hiện |

Số lượng dữ liệu sau khi dọn dẹp:

| Bảng | Số bản ghi |
|---|---:|
| Order | 30 |
| OrderItem | 177 |
| Payment | 30 |
| Product | 64 |

Nhật ký SecurityLog được giữ lại để phục vụ phân tích bảo mật.

Minh chứng: ảnh 84–86.

### 7. Tổng hợp kết quả

| Nhóm kiểm thử | Số trường hợp đạt |
|---|---:|
| API quản lý đơn hàng | 16/16 |
| Giao diện | 11/11 |
| Phân quyền và bảo mật | 15/15 |
| Kiểm tra dữ liệu | 2/2 |
| Tổng cộng | 44/44 |

Kết quả trên là kết quả kiểm thử thủ công do sinh viên thực hiện và xác nhận, bao gồm các trường hợp được kiểm thử lại sau khi sửa lỗi.

TypeScript và ESLint được ghi nhận riêng, không tính vào tổng số 44 trường hợp kiểm thử chức năng.

### 8. Giới hạn kiểm thử

- Chưa thực hiện kiểm thử tải lớn và kiểm thử đồng thời chuyên sâu.
- Chưa kiểm thử giao dịch VNPAY thực tế.
- Chưa kiểm thử đầy đủ nghiệp vụ thanh toán trả góp.
- Chưa triển khai nghiệp vụ hủy đơn, hoàn tiền và hoàn trả tồn kho.
- Chưa có bộ kiểm thử tự động đầy đủ cho chức năng quản lý đơn hàng.
- Cần tiếp tục kiểm thử tích hợp với các chức năng của thành viên khác.

## Giai đoạn 3 – Kiểm thử Market Basket Analysis

**Ngày kiểm thử:** 31/12/2026.

**Môi trường:** Localhost, Next.js, Prisma, MySQL Workbench.

### 1. Kiểm thử tự động thuật toán

| ID | Nội dung kiểm thử | Kết quả mong đợi |
|---|---|---|
| MB01 | Thống kê số đơn hàng | Đếm đúng đơn một món và đa món |
| MB02 | Sản phẩm trùng trong cùng đơn | Không đếm trùng |
| MB03 | Đơn hàng đã hủy | Không đưa vào phân tích |
| MB04 | Đơn hàng không có sản phẩm | Không đưa vào phân tích |
| MB05 | Tính Support | Đúng tỷ lệ xuất hiện đồng thời |
| MB06 | Tính Confidence hai chiều | Đúng xác suất có điều kiện |
| MB07 | Tính Lift | Đúng công thức |
| MB08 | Lọc danh mục | Đúng cặp liên quan, giữ nguyên mẫu số |
| MB09 | Xếp hạng các cặp | Giảm dần theo số đơn mua cùng |
| MB10 | Giới hạn node, edge và topPairs | Không vượt giới hạn cấu hình |
| MB11 | Tập dữ liệu rỗng | Trả về giá trị 0 và danh sách rỗng |
| MB12 | Ngưỡng số lần mua cùng | Loại bỏ các cặp dưới ngưỡng |

Lệnh kiểm thử:

`npx.cmd tsx scripts/test-market-basket.ts`

Minh chứng: ảnh 99 và 115.

### 2. Kiểm thử MySQL và API

| ID | Nội dung kiểm thử | Kết quả |
|---|---|---|
| MB13 | Thống kê giỏ hàng bằng MySQL | PASS |
| MB14 | Truy vấn các cặp mua cùng | PASS |
| MB15 | Tính các chỉ số bằng SQL | PASS |
| MB16 | API trả về chỉ số Market Basket | PASS |
| MB17 | Đối chiếu tổng số đơn hàng | PASS |
| MB18 | Đối chiếu cặp linh kiện đứng đầu | PASS |
| MB19 | API lọc theo danh mục | PASS |
| MB20 | API lọc theo thời gian | PASS |
| MB21 | API lọc theo UTM và đối chiếu MySQL | PASS |

Minh chứng: ảnh 89–98.

### 3. Kiểm thử giao diện

| ID | Nội dung kiểm thử | Kết quả |
|---|---|---|
| MB22 | Hiển thị Network Graph | PASS |
| MB23 | Tooltip của node | PASS |
| MB24 | Tooltip của edge | PASS |
| MB25 | Kéo thả và thu phóng biểu đồ | PASS |
| MB26 | Hiển thị bảng xếp hạng | PASS |
| MB27 | Đối chiếu chỉ số trong bảng | PASS |
| MB28 | Cuộn bảng và kiểm tra thứ tự | PASS |
| MB29 | Lọc danh mục trên Network Graph | PASS |
| MB30 | Lọc danh mục trên bảng xếp hạng | PASS |
| MB31 | Cross-filter từ biểu đồ danh mục | PASS |
| MB32 | Lọc theo thời gian | PASS |
| MB33 | Lọc theo UTM | PASS |
| MB34 | Trạng thái không có dữ liệu | PASS |
| MB35 | Khôi phục bộ lọc mặc định | PASS |

Minh chứng: ảnh 100–112.

### 4. Kiểm tra chất lượng mã nguồn

| Công cụ | Lệnh | Minh chứng |
|---|---|---|
| TypeScript | `npm.cmd run typecheck` | Ảnh 113 |
| ESLint | `npm.cmd run lint` | Ảnh 114 |
| Automated Tests | `npx.cmd tsx scripts/test-market-basket.ts` | Ảnh 115 |

### 5. Tổng kết

- Số trường hợp kiểm thử tự động: 12.
- Số trường hợp kiểm thử MySQL và API: 9.
- Số trường hợp kiểm thử giao diện: 14.
- Tổng số trường hợp kiểm thử: 35.
- Kiểm thử thủ công: 23/23 PASS theo xác nhận của sinh viên thực hiện.
- Kết quả kiểm thử tự động và kiểm tra chất lượng mã nguồn được lưu trong ảnh minh chứng Terminal.

### 6. Giới hạn kiểm thử

- Kiểm thử được thực hiện trên dữ liệu mẫu của dự án.
- Chưa kiểm thử hiệu năng với số lượng đơn hàng lớn.
- Chưa thực hiện kiểm thử tải đồng thời.
- Chưa thực hiện kiểm thử hồi quy toàn bộ hệ thống sau khi tích hợp các nhánh của nhóm.


## Giai đoạn 4 — Financial Analytics

### 1. Mục tiêu kiểm thử

- Kiểm tra tính chính xác của các công thức tài chính.
- Kiểm tra tính nhất quán giữa MySQL, API và Dashboard.
- Kiểm tra bộ lọc thời gian, danh mục và UTM.
- Kiểm tra giao diện Drill-down SKU.
- Đảm bảo không ảnh hưởng đến Market Basket Analysis.

### 2. Môi trường kiểm thử

- Hệ điều hành: Windows.
- IDE: Visual Studio Code.
- Database: MySQL — techforge_pc.
- Công cụ đối chiếu: MySQL Workbench.
- Framework: Next.js, TypeScript, Prisma.
- Nhánh: feat/sv3-data-bi.
- Tài khoản kiểm thử: ADMIN.

### 3. Kiểm thử tự động

File: `scripts/test-financial-analytics.ts`

| STT | Nội dung kiểm thử | Kết quả |
|---:|---|---|
| 1 | Tính doanh thu sản phẩm | PASS |
| 2 | Tính giá vốn sản phẩm | PASS |
| 3 | Tính lợi nhuận gộp sản phẩm | PASS |
| 4 | Tính tổng doanh thu | PASS |
| 5 | Tính tổng giá vốn | PASS |
| 6 | Tính tổng lợi nhuận gộp | PASS |
| 7 | Tính biên lợi nhuận có trọng số | PASS |
| 8 | Loại trừ đơn hàng đã hủy | PASS |
| 9 | Loại trừ đơn hàng rỗng | PASS |
| 10 | Đếm số đơn hàng hợp lệ | PASS |
| 11 | Tính số lượng sản phẩm đã bán | PASS |
| 12 | Tính giá trị đơn hàng trung bình | PASS |
| 13 | Đếm đơn hàng từ Build PC | PASS |
| 14 | Lọc dữ liệu theo CPU | PASS |
| 15 | Lọc danh mục không có doanh thu | PASS |
| 16 | Xử lý lợi nhuận âm | PASS |
| 17 | Trả về đầy đủ 8 danh mục | PASS |
| 18 | Tính hiệu quả kinh doanh CPU | PASS |
| 19 | Đối chiếu tổng doanh thu danh mục | PASS |
| 20 | Đối chiếu tổng giá vốn danh mục | PASS |
| 21 | Đối chiếu tổng lợi nhuận danh mục | PASS |
| 22 | Đối chiếu tỷ trọng doanh thu | PASS |
| 23 | Xử lý tập dữ liệu rỗng | PASS |
| 24 | Xử lý biên lợi nhuận khi doanh thu bằng 0 | PASS |
| 25 | Tính tăng trưởng dương | PASS |
| 26 | Tính tăng trưởng âm | PASS |
| 27 | Xử lý giá trị kỳ trước bằng 0 | PASS |
| 28 | Xử lý lợi nhuận kỳ trước âm | PASS |
| 29 | Xử lý nhiều dòng sản phẩm trong cùng đơn | PASS |
| 30 | Phân tích danh mục với dữ liệu rỗng | PASS |

Kết quả: 30/30 PASS.

### 4. Kiểm thử tích hợp

| STT | Nội dung kiểm thử | Kết quả |
|---:|---|---|
| 1 | KPI tài chính khớp dữ liệu mẫu | PASS |
| 2 | Lọc danh mục CPU | PASS |
| 3 | Bỏ lọc danh mục CPU | PASS |
| 4 | Lọc UTM user_share | PASS |
| 5 | Xử lý khoảng thời gian 7d không có dữ liệu | PASS |
| 6 | Reset Filter | PASS |
| 7 | Market Basket hoạt động sau khi cập nhật | PASS |
| 8 | Dashboard hiển thị bình thường | PASS |

Kết quả: 8/8 PASS.

### 5. Đối chiếu dữ liệu tài chính

Phạm vi: 180 ngày, tất cả danh mục và tất cả UTM.

| Chỉ số | Giá trị |
|---|---:|
| Tổng doanh thu | 818.490.000 VND |
| Tổng giá vốn | 704.980.000 VND |
| Lợi nhuận gộp | 113.510.000 VND |
| Biên lợi nhuận | 13,87% |
| Số đơn hợp lệ | 25 |
| Số lượng sản phẩm đã bán | 149 |
| AOV | 32.739.600 VND |

### 6. Kiểm thử hồi quy và chất lượng mã nguồn

| Nội dung | Kết quả |
|---|---|
| Market Basket Analysis | 12/12 PASS |
| TypeScript typecheck | PASS |
| ESLint | PASS |

### 7. Tổng hợp kết quả

| Nhóm kiểm thử | Tổng | PASS | FAIL |
|---|---:|---:|---:|
| Financial Analytics tự động | 30 | 30 | 0 |
| Kiểm thử tích hợp | 8 | 8 | 0 |
| Market Basket hồi quy | 12 | 12 | 0 |
| Tổng cộng | 50 | 50 | 0 |

Typecheck và ESLint được đánh giá riêng,
không tính vào tổng số test case.

### 8. Giới hạn kiểm thử

- Bộ kiểm thử tự động tập trung vào logic tính toán.
- Chưa có bộ kiểm thử tự động end-to-end cho Dashboard.
- Chưa kiểm thử tải lớn và nhiều request đồng thời.
- Doanh thu được tính theo đơn hàng hợp lệ,
  không đồng nghĩa với doanh thu đã thực thu.
- Lợi nhuận được tính là lợi nhuận gộp.
- Không thay đổi dữ liệu MySQL trong kiểm thử tự động.

### 9. Minh chứng

- [MySQL category analysis](images/119-financial-mysql-category-analysis.png)
- [Financial category table](images/120-financial-category-table.png)
- [Financial category chart](images/121-financial-category-chart.png)
- [SKU drill-down](images/122-financial-sku-drilldown.png)
- [Automated tests](images/123-financial-automated-tests.png)
- [Financial KPI final](images/124-financial-kpi-final.png)

## Giai đoạn 5 – Kiểm thử Build PC Conversion Funnel

**Ngày kiểm thử:** 31/12/2026

### 1. Kiểm thử tự động

**File:** `scripts/test-build-conversion.ts`

| STT | Nội dung kiểm thử | Kết quả |
|---|---|---|
| 1 | Đếm phiên bắt đầu duy nhất | PASS |
| 2 | Đếm phiên hoàn thành | PASS |
| 3 | Đếm phiên thêm vào giỏ hàng | PASS |
| 4 | Đếm phiên bắt đầu thanh toán | PASS |
| 5 | Đếm phiên ghi nhận mua hàng | PASS |
| 6 | Tính tỷ lệ hoàn thành | PASS |
| 7 | Tính tỷ lệ chuyển đổi tổng thể | PASS |
| 8 | Tính tỷ lệ chuyển đổi từng giai đoạn so với bước đầu | PASS |
| 9 | Tính tỷ lệ chuyển đổi giữa hai bước liên tiếp | PASS |
| 10 | Tính số phiên rời bỏ | PASS |
| 11 | Tính tỷ lệ rời bỏ | PASS |
| 12 | Xử lý sự kiện trùng lặp | PASS |
| 13 | Loại bỏ hành trình sai thứ tự | PASS |
| 14 | Sắp xếp sự kiện theo thời gian | PASS |
| 15 | Loại bỏ mua hàng không qua Build PC | PASS |
| 16 | Loại bỏ sự kiện giỏ hàng riêng lẻ có nguồn xác định | PASS |
| 17 | Tương thích dữ liệu cũ thiếu metadata | PASS |
| 18 | Xử lý dữ liệu rỗng | PASS |
| 19 | Xử lý dữ liệu không hợp lệ | PASS |
| 20 | Kiểm tra tính hợp lệ của số phiên và tỷ lệ | PASS |

**Kết quả: 20/20 PASS.**

### 2. Kiểm thử tích hợp Dashboard

| STT | Nội dung kiểm thử | Kết quả |
|---|---|---|
| 1 | Funnel với bộ lọc 180 ngày | PASS |
| 2 | KPI Conversion Rate 33,3% | PASS |
| 3 | Bảng thống kê năm giai đoạn | PASS |
| 4 | Tooltip chuyển đổi và rời bỏ | PASS |
| 5 | Bộ lọc UTM | PASS |
| 6 | Trạng thái không có dữ liệu | PASS |
| 7 | Tương thích Market Basket | PASS |
| 8 | Tương thích Financial Analytics | PASS |

**Kết quả: 8/8 PASS.**

### 3. Kiểm thử Event Tracking thực tế

- Ghi nhận thành công hành trình Build PC tự động đến Checkout.
- Session ID nhất quán trong cùng hành trình.
- Ghi nhận đầy đủ các sự kiện build_pc_start, build_pc_complete, add_to_cart và begin_checkout.
- Phát hiện sự kiện begin_checkout trùng lặp; thuật toán Funnel xử lý theo phiên duy nhất.
- Kiểm tra lại UTM bằng đường dẫn nhập trực tiếp và xác nhận nguồn user_share.
- Không phát sinh purchase do chưa xác nhận đặt hàng.
- Xóa thành công 11 bản ghi kiểm thử.
- Xác nhận Safe Update Mode đã được bật lại.

### 4. Kiểm thử hồi quy

| Bộ kiểm thử | Kết quả |
|---|---|
| Market Basket | 12/12 PASS |
| Financial Analytics | 30/30 PASS |
| TypeScript Typecheck | PASS |
| ESLint | PASS |

### 5. Tổng hợp kết quả

| Nhóm kiểm thử định lượng | Số lượng | PASS | FAIL |
|---|---:|---:|---:|
| Build Conversion tự động | 20 | 20 | 0 |
| Tích hợp Dashboard | 8 | 8 | 0 |
| Hồi quy Market Basket | 12 | 12 | 0 |
| Hồi quy Financial Analytics | 30 | 30 | 0 |
| **Tổng cộng** | **70** | **70** | **0** |

Các kiểm tra Event Tracking, MySQL, TypeScript và ESLint được ghi nhận riêng, không cộng vào tổng 70 trường hợp trên.

### 6. Giới hạn kiểm thử

- Chưa kiểm thử toàn bộ hành trình đặt hàng và thanh toán VNPay Sandbox thực tế.
- Chưa kiểm thử riêng hành trình hoàn chỉnh của Build PC thủ công và AI Advisor trên trình duyệt.
- Chưa kiểm thử hết hạn phiên sau 30 phút trong điều kiện thực tế.
- Chưa xác minh đầy đủ thứ tự sự kiện khi nhiều yêu cầu được gửi đồng thời.
- Conversion Funnel phản ánh hành vi theo phiên, không phải tỷ lệ thanh toán thành công.

### 7. Minh chứng

- [126 – MySQL Validation](images/126-build-conversion-mysql-validation.png)
- [127 – Event Tracking](images/127-build-conversion-event-tracking.png)
- [128 – Automated Tests](images/128-build-conversion-automated-tests.png)
- [129 – Final Dashboard](images/129-build-conversion-dashboard-final.png)

## Giai đoạn 6 — Kiểm thử hoàn thiện Dashboard

**Ngày kiểm thử:** 01/01/2027

### 1. Môi trường kiểm thử

- Hệ điều hành: Windows.
- Công cụ phát triển: Visual Studio Code.
- Cơ sở dữ liệu: MySQL, MySQL Workbench.
- Ứng dụng: Next.js, Prisma, ECharts.
- Địa chỉ kiểm thử: http://localhost:3000.
- Nhánh Git: `feat/sv3-data-bi`.
- Vai trò kiểm thử: ADMIN, STAFF.
- Công cụ kiểm thử: DevTools, TypeScript, ESLint và các script kiểm thử tự động.

### 2. Kết quả kiểm thử thủ công

| Mã nhóm | Nội dung kiểm thử | Tổng | PASS | FAIL |
|---|---|---:|---:|---:|
| GD6-01 | Điều hướng ADMIN | 7 | 7 | 0 |
| GD6-02 | Điều hướng STAFF | 6 | 6 | 0 |
| GD6-03 | Bộ lọc và Cross-filter | 10 | 10 | 0 |
| GD6-04 | Phân tích doanh thu UTM | 9 | 9 | 0 |
| GD6-05 | Bộ lọc Severity | 8 | 8 | 0 |
| GD6-06 | Security Dashboard | 12 | 12 | 0 |
| GD6-07 | Dashboard Loading, Error, Retry | 5 | 5 | 0 |
| GD6-08 | SKU Drilldown | 8 | 8 | 0 |
| GD6-09 | Responsive Mobile | 7 | 7 | 0 |
| GD6-10 | Responsive Tablet | 5 | 5 | 0 |
| GD6-11 | Responsive Desktop | 5 | 5 | 0 |
| GD6-12 | Kiểm thử tích hợp Dashboard | 14 | 14 | 0 |
| **Tổng** | | **96** | **96** | **0** |

### 3. Kiểm thử tự động hồi quy

| Script kiểm thử | Tổng | PASS | FAIL |
|---|---:|---:|---:|
| `scripts/test-market-basket.ts` | 12 | 12 | 0 |
| `scripts/test-financial-analytics.ts` | 30 | 30 | 0 |
| `scripts/test-build-conversion.ts` | 20 | 20 | 0 |
| **Tổng** | **62** | **62** | **0** |

### 4. Kiểm tra mã nguồn

| Lệnh | Kết quả |
|---|---|
| `npm.cmd run typecheck` | PASS |
| `npm.cmd run lint` | PASS |

### 5. Kiểm thử dữ liệu và các trường hợp đặc biệt

- Đối chiếu doanh thu, lợi nhuận, số đơn hàng và AOV theo nguồn UTM với MySQL.
- Đối chiếu số lượng sự kiện bảo mật theo loại và mức độ nghiêm trọng.
- Đối chiếu số lượng giao dịch VNPay và trạng thái checksum lưu trong cơ sở dữ liệu.
- Kiểm tra bộ lọc không có dữ liệu.
- Kiểm tra Loading khi mô phỏng mạng chậm.
- Kiểm tra Error khi trình duyệt ở chế độ Offline.
- Kiểm tra Retry sau khi khôi phục kết nối.
- Kiểm tra hủy request khi thay đổi bộ lọc hoặc đóng hộp thoại SKU.
- Kiểm tra Responsive tại các kích thước 390 × 844, 768 × 1024 và 1440 × 900.

### 6. Tổng hợp kết quả

| Hạng mục | Kết quả |
|---|---:|
| Lượt kiểm thử thủ công | 96/96 PASS |
| Kiểm thử tự động hồi quy | 62/62 PASS |
| **Tổng lượt kiểm thử** | **158/158 PASS** |
| Tỷ lệ thành công | 100% |

Kết quả được tổng hợp từ các checklist kiểm thử và xác nhận thực hiện trên môi trường local. Một số chức năng được kiểm tra lại trong nhiều nhóm, do đó tổng số lượt kiểm thử không tương đương số test case độc lập.

### 7. Minh chứng

Ảnh minh chứng từ 131 đến 145 được lưu tại thư mục `docs/sv3/images/` và liệt kê chi tiết trong `WORKLOG.md`.

### 8. Giới hạn và công việc tiếp theo

- Chưa thực hiện production build.
- Chưa kiểm thử trên nhiều thiết bị vật lý.
- Chưa xác minh giao dịch VNPay thực tế trong phạm vi giai đoạn này.
- Chưa kiểm thử toàn diện tải đồng thời và hiệu năng hệ thống.
- Tiếp tục kiểm thử tích hợp toàn hệ thống, phân quyền, bảo mật và production build trong giai đoạn 7.

**Kết luận:** Các nội dung kiểm thử thuộc phạm vi giai đoạn 6 đã đạt kết quả mong đợi.

## Giai đoạn 7 – Báo cáo kiểm thử tích hợp toàn hệ thống

### 1. Môi trường kiểm thử

- Hệ điều hành: Windows.
- IDE: Visual Studio Code.
- Cơ sở dữ liệu: MySQL – techforge_pc.
- Công cụ quản lý cơ sở dữ liệu: MySQL Workbench.
- Nhánh Git: feat/sv3-data-bi.
- Môi trường chạy: Development và Production trên localhost.

### 2. Kiểm thử phân quyền RBAC

| Hạng mục | Số ca | PASS | FAIL |
|---|---:|---:|---:|
| Phân quyền truy cập API | 16 | 16 | 0 |
| Truy cập trang quản trị trái quyền | 6 | 6 | 0 |
| **Tổng cộng** | **22** | **22** | **0** |

Phát hiện và khắc phục lỗi API trả về HTML thay vì JSON khi người dùng không có quyền truy cập. Kiểm thử lại sau khi sửa lỗi cho kết quả đúng với mã trạng thái HTTP và cấu trúc phản hồi API.

### 3. Kiểm thử bảo mật

| Hạng mục | Số ca | PASS | FAIL |
|---|---:|---:|---:|
| Invalid Authentication Token | 4 | 4 | 0 |
| Unauthorized Mutation | 4 | 4 | 0 |
| CSRF Unit Test | 10 | 10 | 0 |
| CSRF Integration Test | 3 | 3 | 0 |
| Input Validation | 7 | 7 | 0 |
| Rate Limit Unit Test | 10 | 10 | 0 |
| Rate Limit Login API | 7 | 7 | 0 |
| **Tổng cộng** | **45** | **45** | **0** |

Kiểm thử CSRF Integration được thực hiện bằng cách gọi trực tiếp hàm bảo vệ. Kiểm thử Rate Limit tự động sử dụng cơ chế lưu trữ nội bộ. Các trường hợp Input Validation kiểm tra khả năng từ chối payload không hợp lệ, chưa cô lập đầy đủ từng trường dữ liệu.

### 4. Kiểm thử tích hợp nghiệp vụ

| Luồng nghiệp vụ | Kết quả |
|---|---|
| Đồng bộ quản lý sản phẩm và cửa hàng | PASS |
| Quản lý đơn hàng và phân quyền dữ liệu tài chính | PASS |
| Market Basket và đối chiếu SQL | PASS |
| Financial Analytics và đối chiếu SQL | PASS |
| Build PC Conversion Funnel | PASS |
| Security Dashboard và SecurityLog | PASS |

Kết quả: 6/6 luồng nghiệp vụ đạt yêu cầu trong phạm vi kiểm thử.

### 5. Kiểm tra tính toàn vẹn dữ liệu

| Hạng mục | Số lỗi phát hiện |
|---|---:|
| OrderItem thiếu Order | 0 |
| OrderItem thiếu Product | 0 |
| Payment thiếu Order | 0 |
| Product thiếu Category | 0 |
| Giá trị OrderItem không hợp lệ | 0 |
| Giá sản phẩm âm | 0 |
| Số tiền thanh toán âm | 0 |

Kết quả: 7/7 kiểm tra PASS.

Số lượng bản ghi nghiệp vụ sau kiểm thử được giữ nguyên: 64 Product, 30 Order, 177 OrderItem và 30 Payment.

### 6. Kiểm thử hồi quy tự động

| Script kiểm thử | Số ca | PASS | FAIL |
|---|---:|---:|---:|
| test-market-basket.ts | 12 | 12 | 0 |
| test-financial-analytics.ts | 30 | 30 | 0 |
| test-build-conversion.ts | 20 | 20 | 0 |
| test-csrf.ts | 10 | 10 | 0 |
| test-csrf-integration.ts | 3 | 3 | 0 |
| test-rate-limit.ts | 10 | 10 | 0 |
| **Tổng cộng** | **85** | **85** | **0** |

### 7. Kiểm thử tổng hợp và Production

| Hạng mục | Kết quả |
|---|---|
| npm run verify | 12/12 PASS |
| npm run typecheck | PASS |
| npm run lint | PASS |
| npm run build | PASS |
| npm run start | PASS |
| Production Smoke Test | 12/12 PASS |

Ứng dụng được kiểm tra ở chế độ production trên localhost, bao gồm đăng nhập, Dashboard, bộ lọc, biểu đồ, SKU Drilldown, quản lý sản phẩm, quản lý đơn hàng, đăng xuất và kiểm soát truy cập của Guest.

### 8. Giới hạn kiểm thử

- Chưa thực hiện kiểm thử tải lớn và truy cập đồng thời.
- Chưa kiểm thử Upstash Redis và giao dịch VNPay thực tế.
- Chưa triển khai production trên hosting.
- Chưa kiểm thử CSRF HTTP end-to-end đầy đủ.
- Chưa xác minh độc lập sự kiện purchase với giao dịch thanh toán.
- Các vấn đề tiềm ẩn của API backend dùng chung cần phối hợp với thành viên phụ trách.

### 9. Kết luận

Các hạng mục kiểm thử trong phạm vi giai đoạn 7 đã đạt kết quả mong đợi sau khi khắc phục lỗi phát hiện trong quá trình thực hiện.

Các nhóm kiểm thử hồi quy và Verify System có thể bao gồm những chức năng hoặc ca kiểm thử đã được thực hiện trước đó. Vì vậy, không cộng dồn các nhóm kết quả thành tổng số ca kiểm thử độc lập.

Minh chứng kiểm thử được lưu tại `docs/sv3/images/`, từ ảnh 147 đến ảnh 160.

