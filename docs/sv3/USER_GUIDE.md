# TECHFORGE PC – HƯỚNG DẪN SỬ DỤNG CHỨC NĂNG SV3

## 1. Giới thiệu

TechForge PC là website thương mại điện tử linh kiện máy tính và thiết bị công nghệ tích hợp công cụ Build PC tự động.

Phạm vi công việc SV3 – Data & BI Dashboard bao gồm:

- Quản lý sản phẩm, tồn kho và giá vốn.
- Quản lý đơn hàng và theo dõi trạng thái thanh toán.
- Phân tích các cặp linh kiện thường được mua cùng nhau.
- Phân tích doanh thu và biên lợi nhuận theo danh mục.
- Phân tích tỷ lệ chuyển đổi từ công cụ Build PC.
- Phân tích nguồn truy cập UTM.
- Theo dõi sự kiện bảo mật.
- Kiểm thử tích hợp, phân quyền và tính nhất quán dữ liệu.

## 2. Yêu cầu môi trường

| Thành phần | Công nghệ |
|---|---|
| Framework | Next.js App Router |
| Ngôn ngữ | TypeScript |
| Runtime | Node.js |
| Database | MySQL 8.0 |
| ORM | Prisma |
| Biểu đồ | Apache ECharts |
| Giao diện | Tailwind CSS, shadcn/ui |
| IDE | Visual Studio Code |
| Quản lý database | MySQL Workbench |
| Quản lý mã nguồn | Git, GitHub |

## 3. Cài đặt và khởi chạy

### 3.1. Tải mã nguồn

```bash
git clone https://github.com/24110180-create/Nhom08_Website-TMDT-Linh-Kien-PC-TechForge.git
cd Nhom08_Website-TMDT-Linh-Kien-PC-TechForge
git switch feat/sv3-data-bi
```

### 3.2. Cài đặt thư viện

```powershell
npm.cmd install
```

Thực hiện theo hướng dẫn của dự án nếu môi trường yêu cầu phê duyệt install scripts cho Prisma và esbuild.

### 3.3. Cấu hình cơ sở dữ liệu

1. Khởi động MySQL Server.
2. Mở MySQL Workbench.
3. Import file `database/techforge_pc.sql` vào môi trường phát triển.
4. Kiểm tra database `techforge_pc` và các bảng dữ liệu.
5. Tạo file `.env` dựa trên file cấu hình mẫu của dự án.
6. Cấu hình DATABASE_URL, JWT secret và các biến môi trường cần thiết.

Lưu ý: File SQL có thể tạo lại các bảng và dữ liệu mẫu. Không import trực tiếp vào cơ sở dữ liệu đang chứa dữ liệu quan trọng nếu chưa sao lưu.

Không commit file `.env`, mật khẩu database hoặc khóa bí mật lên GitHub.

### 3.4. Sinh Prisma Client

```powershell
npm.cmd run db:generate
```

### 3.5. Chạy Development

```powershell
npm.cmd run dev
```

Truy cập: http://localhost:3000

### 3.6. Chạy Production

Dừng development server trước khi thực hiện:

```powershell
npm.cmd run build
npm.cmd run start
```

Truy cập: http://localhost:3000

## 4. Tài khoản và phân quyền

Các tài khoản dưới đây chỉ sử dụng với dữ liệu mẫu trong môi trường phát triển.

| Vai trò | Email | Mật khẩu mẫu |
|---|---|---|
| ADMIN | admin@techforge.vn | 123456 |
| STAFF | staff@techforge.vn | 123456 |
| CUSTOMER | customer@techforge.vn | 123456 |

| Chức năng | ADMIN | STAFF | CUSTOMER |
|---|---|---|---|
| Truy cập cửa hàng | Có | Có | Có |
| Quản lý sản phẩm | Có | Có | Không |
| Quản lý đơn hàng | Có | Có | Không |
| Admin Dashboard | Có | Không | Không |
| API Analytics | Có | Không | Không |
| Xem giá vốn và lợi nhuận trong chi tiết đơn hàng quản trị | Có | Không | Không |

Các tài khoản mẫu và mật khẩu mặc định không được sử dụng trong môi trường triển khai thực tế.

## 5. Hướng dẫn sử dụng Admin Dashboard

Đăng nhập bằng tài khoản ADMIN và truy cập:

http://localhost:3000/admin/dashboard

### 5.1. Bộ lọc dữ liệu

Dashboard hỗ trợ:

- Khoảng thời gian: 7, 30, 90 và 180 ngày.
- Danh mục linh kiện.
- Nguồn truy cập UTM.
- Mức độ nghiêm trọng của SecurityLog.
- Cross-filter giữa các biểu đồ có hỗ trợ tương tác.
- Xóa bộ lọc đang áp dụng và tải lại dữ liệu.

Phạm vi tác động của từng bộ lọc được thể hiện trong Dashboard. Không phải tất cả bộ lọc đều áp dụng cho mọi biểu đồ.

### 5.2. KPI tổng quan

Các chỉ số chính:

- Tổng doanh thu.
- Tổng giá vốn.
- Lợi nhuận gộp.
- Biên lợi nhuận.
- Số lượng đơn hàng.
- Số lượng sản phẩm bán ra.
- Giá trị đơn hàng trung bình.
- Tỷ lệ chuyển đổi Build PC.
- Cảnh báo bảo mật.

Dữ liệu tài chính được tính từ các đơn hàng không bị hủy và sử dụng giá bán, giá vốn được lưu tại OrderItem.

### 5.3. Market Basket Analysis

Biểu đồ mạng thể hiện mối quan hệ giữa các linh kiện thường xuất hiện cùng nhau trong đơn hàng.

Các chỉ số phân tích:

- Order Count: Số đơn hàng chứa đồng thời hai sản phẩm.
- Support: Tỷ lệ đơn hàng chứa đồng thời hai sản phẩm.
- Confidence A → B: Tỷ lệ đơn hàng chứa B trong số các đơn hàng chứa A.
- Confidence B → A: Tỷ lệ đơn hàng chứa A trong số các đơn hàng chứa B.
- Lift: Mức độ liên hệ giữa hai sản phẩm so với trường hợp xuất hiện độc lập.

Người dùng có thể di chuyển, phóng to, thu nhỏ biểu đồ và xem thông tin chi tiết khi tương tác với các nút hoặc cạnh.

Bảng Top Pairs hỗ trợ tra cứu các cặp sản phẩm và chỉ số phân tích tương ứng.

### 5.4. Financial Analytics

Biểu đồ kết hợp cột và đường thể hiện doanh thu, giá vốn, lợi nhuận gộp và biên lợi nhuận theo danh mục.

Công thức:

- Doanh thu = Tổng (số lượng × đơn giá bán).
- Giá vốn = Tổng (số lượng × đơn giá vốn).
- Lợi nhuận gộp = Doanh thu − Giá vốn.
- Biên lợi nhuận = Lợi nhuận gộp / Doanh thu × 100%.
- AOV = Doanh thu / Số đơn hàng.

Các trường hợp không có doanh thu được xử lý riêng để tránh chia cho 0.

Chức năng SKU Drilldown cho phép xem chi tiết doanh thu, giá vốn, lợi nhuận, số lượng bán và tồn kho của từng sản phẩm thuộc danh mục.

Lợi nhuận gộp không đồng nghĩa với lợi nhuận ròng hoặc doanh thu thực tế đã thu tiền.

### 5.5. Build PC Conversion Funnel

Phễu chuyển đổi gồm năm bước:

1. Bắt đầu Build PC.
2. Hoàn thành cấu hình.
3. Thêm vào giỏ hàng.
4. Bắt đầu thanh toán.
5. Ghi nhận mua hàng.

Hệ thống phân tích các sự kiện theo sessionId và thứ tự thời gian, hạn chế việc đếm trùng sự kiện trong cùng một phiên.

Tỷ lệ chuyển đổi tổng thể:

Conversion Rate = Số session đạt bước mua hàng / Số session bắt đầu Build PC × 100%.

Sự kiện purchase là dữ liệu theo dõi hành vi, chưa phải bằng chứng xác nhận giao dịch thanh toán thành công.

### 5.6. UTM Analytics

Hỗ trợ phân tích nguồn truy cập và hiệu quả kinh doanh theo từng kênh.

Các chỉ số bao gồm:

- Doanh thu.
- Lợi nhuận gộp.
- Số đơn hàng.
- Biên lợi nhuận.
- Giá trị đơn hàng trung bình.
- Tỷ trọng doanh thu.

Người dùng có thể lựa chọn nguồn UTM để phân tích chi tiết các biểu đồ có hỗ trợ bộ lọc này.

### 5.7. Security Dashboard

Hiển thị các nhóm sự kiện bảo mật như:

- Truy cập trái quyền.
- Đăng nhập thất bại.
- Vượt giới hạn request.
- CSRF Origin không hợp lệ.
- Lỗi xác thực dữ liệu.
- Sự kiện checksum không hợp lệ.

Dashboard cung cấp bảng SecurityLog, biểu đồ thống kê sự kiện và các chỉ số Payment Integrity.

Chỉ số checksum được tính từ trạng thái lưu trong dữ liệu thanh toán VNPay. Sự kiện checksum không hợp lệ được thống kê riêng.

## 6. Quản lý sản phẩm

Truy cập: http://localhost:3000/admin/products

Chức năng dành cho ADMIN và STAFF:

- Xem danh sách sản phẩm.
- Tìm kiếm theo thông tin sản phẩm.
- Lọc theo danh mục và trạng thái.
- Phân trang.
- Thêm sản phẩm.
- Cập nhật thông tin sản phẩm.
- Cập nhật giá bán, giá vốn và tồn kho.
- Cập nhật thông số kỹ thuật.
- Bật hoặc tắt trạng thái kinh doanh.

Sản phẩm được vô hiệu hóa thay vì xóa vật lý để hạn chế ảnh hưởng đến dữ liệu đơn hàng lịch sử.

## 7. Quản lý đơn hàng

Truy cập: http://localhost:3000/admin/orders

Chức năng dành cho ADMIN và STAFF:

- Xem danh sách đơn hàng.
- Tìm kiếm theo mã đơn và thông tin khách hàng.
- Lọc theo trạng thái đơn hàng.
- Lọc theo phương thức và trạng thái thanh toán.
- Phân biệt đơn hàng có liên kết Build PC.
- Xem chi tiết sản phẩm trong đơn hàng.
- Xem lịch sử thanh toán.
- Cập nhật trạng thái xử lý đơn hàng.

Luồng trạng thái được hỗ trợ:

```text
PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED
```

Hệ thống kiểm tra điều kiện chuyển trạng thái và điều kiện thanh toán tương ứng.

Chức năng hủy đơn hàng, hoàn tiền và hoàn tồn kho chưa được bổ sung trong API quản trị SV3 do cần thống nhất quy trình nghiệp vụ với nhóm.

## 8. Các API liên quan đến SV3

| Phương thức | Endpoint | Chức năng |
|---|---|---|
| GET | /api/admin/products | Danh sách sản phẩm quản trị |
| POST | /api/admin/products | Thêm sản phẩm |
| GET | /api/admin/products/[id] | Chi tiết sản phẩm |
| PATCH | /api/admin/products/[id] | Cập nhật sản phẩm |
| DELETE | /api/admin/products/[id] | Vô hiệu hóa sản phẩm |
| GET | /api/admin/orders | Danh sách đơn hàng |
| GET | /api/admin/orders/[id] | Chi tiết đơn hàng |
| PATCH | /api/admin/orders/[id] | Cập nhật trạng thái |
| POST | /api/events | Ghi nhận sự kiện |
| GET | /api/analytics | Dữ liệu Dashboard |
| GET | /api/analytics/drilldown | Phân tích chi tiết SKU |

Các API quản trị sử dụng xác thực, kiểm tra vai trò và định dạng phản hồi JSON thống nhất.

## 9. Hướng dẫn chạy kiểm thử

### 9.1. Kiểm thử phân tích dữ liệu

```powershell
npx.cmd tsx scripts/test-market-basket.ts
npx.cmd tsx scripts/test-financial-analytics.ts
npx.cmd tsx scripts/test-build-conversion.ts
```

### 9.2. Kiểm thử bảo mật

```powershell
npx.cmd tsx --env-file=.env scripts/test-csrf.ts
npx.cmd tsx --env-file=.env scripts/test-csrf-integration.ts
npx.cmd tsx --env-file=.env scripts/test-rate-limit.ts
```

Script kiểm thử CSRF Integration có thể tạo thêm bản ghi SecurityLog. Chỉ chạy trên cơ sở dữ liệu kiểm thử hoặc môi trường phát triển phù hợp.

### 9.3. Kiểm tra tổng hợp

```powershell
npm.cmd run verify
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
```

Kết quả kiểm thử đã ghi nhận:

- 85/85 ca kiểm thử hồi quy tự động PASS.
- 12/12 Verify System PASS.
- 12/12 Production Smoke Test PASS.
- Typecheck, Lint và Production Build thành công.

## 10. Tài liệu và minh chứng

| File hoặc thư mục | Nội dung |
|---|---|
| docs/sv3/WORKLOG.md | Nhật ký thực hiện công việc |
| docs/sv3/AI_USAGE.md | Khai báo sử dụng AI |
| docs/sv3/TEST_REPORT.md | Báo cáo kiểm thử |
| docs/sv3/USER_GUIDE.md | Hướng dẫn sử dụng chức năng SV3 |
| docs/sv3/images/ | Ảnh minh chứng |
| docs/PROJECT_CONTEXT.md | Kiến trúc và phân công dự án |
| docs/GUIDE.md | Hướng dẫn chung của dự án |

## 11. Giới hạn hiện tại

- Chưa kiểm thử hiệu năng với dữ liệu lớn và nhiều người dùng đồng thời.
- Chưa triển khai trên hosting thực tế.
- Chưa kiểm thử Upstash Redis và giao dịch VNPay thực tế.
- Chưa kiểm thử CSRF HTTP end-to-end đầy đủ.
- Phân tích chuyển đổi dựa trên session và sự kiện theo dõi.
- Phân tích tài chính sử dụng lợi nhuận gộp.
- Các chức năng backend dùng chung cần được phối hợp kiểm tra khi tích hợp các nhánh của nhóm.
- Chức năng chia sẻ cấu hình thuộc phạm vi SV2. Phạm vi phụ trách Remarketing cần được nhóm thống nhất.

## 12. Thông tin bàn giao

- Dự án: TechForge PC – Nhóm 08.
- Vai trò: SV3 – Data & BI Dashboard.
- Nhánh phát triển: feat/sv3-data-bi.
- Repository: https://github.com/24110180-create/Nhom08_Website-TMDT-Linh-Kien-PC-TechForge

Việc tích hợp mã nguồn vào develop hoặc main cần được thực hiện theo quy trình review và thống nhất của nhóm.