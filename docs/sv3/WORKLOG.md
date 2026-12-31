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

## Giai đoạn 3 – Market Basket Analysis

**Ngày thực hiện:** 31/12/2026

**Trạng thái:** Hoàn thành triển khai và kiểm thử chức năng.

### Công việc đã thực hiện

- Khảo sát biểu đồ Network Graph hiện có trên Dashboard.
- Truy vấn MySQL để xác định số đơn hàng hợp lệ và các cặp linh kiện thường được mua cùng nhau.
- Xây dựng module Market Basket Analysis độc lập.
- Loại bỏ đơn hàng đã hủy, đơn hàng không có sản phẩm và xử lý sản phẩm trùng lặp trong cùng đơn hàng.
- Tính toán số lần mua cùng, Support, Confidence hai chiều và Lift.
- Tích hợp module phân tích vào API Analytics.
- Giới hạn số lượng node và edge để cải thiện khả năng hiển thị biểu đồ.
- Cải tiến Network Graph với Force Layout, tooltip chi tiết, kéo thả và thu phóng.
- Bổ sung bốn chỉ số tổng quan về giỏ hàng.
- Xây dựng bảng xếp hạng tối đa 50 cặp linh kiện thường được mua cùng nhau.
- Tích hợp bộ lọc thời gian, danh mục, UTM và Cross-filter.
- Xử lý trạng thái dữ liệu rỗng.
- Xây dựng 12 trường hợp kiểm thử tự động cho thuật toán Market Basket.
- Kiểm tra TypeScript, ESLint và đối chiếu kết quả với MySQL.

### Các file được tạo mới hoặc cập nhật

| File | Nội dung |
|---|---|
| `src/lib/market-basket.ts` | Thuật toán phân tích Market Basket |
| `src/app/api/analytics/route.ts` | Tích hợp kết quả phân tích vào API |
| `src/components/dashboard/admin-dashboard-client.tsx` | Cải tiến Network Graph và bảng xếp hạng |
| `scripts/test-market-basket.ts` | Kiểm thử tự động thuật toán |

### Kết quả thực hiện

Với bộ lọc thời gian 180 ngày và không giới hạn danh mục, UTM:

| Chỉ số | Kết quả |
|---|---:|
| Tổng đơn hàng phân tích | 25 |
| Đơn hàng một sản phẩm | 1 |
| Đơn hàng đa sản phẩm | 24 |
| Tỷ lệ đơn hàng đa sản phẩm | 96% |
| Số sản phẩm khác nhau | 42 |
| Tổng số cặp linh kiện | 135 |
| Số cặp linh kiện trong bảng xếp hạng | 50 |

Khi lọc danh mục CPU, hệ thống xác định được 37 cặp linh kiện liên quan.

### Kiểm thử

- Kiểm thử thuật toán bằng dữ liệu mẫu.
- Đối chiếu các chỉ số với truy vấn MySQL.
- Kiểm thử API Analytics.
- Kiểm thử tương tác Network Graph.
- Kiểm thử bảng xếp hạng và các bộ lọc.
- Kiểm thử trạng thái không có dữ liệu.
- Kiểm tra TypeScript và ESLint.

Các bước kiểm thử được sinh viên trực tiếp thực hiện trên môi trường local.

### Giới hạn và lưu ý

- Dữ liệu phân tích bao gồm các đơn hàng có sản phẩm và chưa bị hủy, không đồng nghĩa với các giao dịch đã thanh toán thành công.
- Bộ lọc danh mục giới hạn các cặp được hiển thị nhưng không thay đổi mẫu số tính Support.
- Biểu đồ giới hạn tối đa 20 node và 32 edge.
- Support, Confidence và Lift phản ánh mối liên hệ thống kê, không khẳng định quan hệ nhân quả.
- Chưa thực hiện kiểm thử hiệu năng trên tập dữ liệu lớn.

### Minh chứng

Ảnh minh chứng được lưu trong thư mục `docs/sv3/images/`, từ ảnh số 88 đến 115.

### Công việc tiếp theo

Giai đoạn 4 – Phân tích doanh thu, lợi nhuận và biên lợi nhuận theo danh mục sản phẩm.


## Giai đoạn 4 — Financial Analytics

- Ngày thực hiện: 31/12/2026.
- Người thực hiện: SV3.
- Nhánh: `feat/sv3-data-bi`.
- Trạng thái: Hoàn thành lập trình và kiểm thử.

### Công việc thực hiện

- Rà soát công thức doanh thu, giá vốn, lợi nhuận gộp và biên lợi nhuận.
- Đối chiếu dữ liệu tài chính bằng MySQL Workbench.
- Xây dựng module financial-analytics.ts để tái sử dụng logic tính toán.
- Cải tiến API Analytics và API Drill-down SKU.
- Bổ sung tổng giá vốn, lợi nhuận gộp và số lượng sản phẩm đã bán.
- Cải tiến cách tính tỷ lệ tăng trưởng khi kỳ trước bằng 0 hoặc có lợi nhuận âm.
- Nâng cấp biểu đồ doanh thu, giá vốn, lợi nhuận và biên lợi nhuận theo danh mục.
- Xây dựng bảng phân tích tài chính cho 8 danh mục linh kiện.
- Hỗ trợ lọc chéo dữ liệu theo danh mục, thời gian và UTM.
- Cải tiến giao diện Drill-down SKU, phân biệt biên lợi nhuận thực tế và dự kiến.
- Xây dựng bộ kiểm thử tự động gồm 30 trường hợp.
- Kiểm thử tích hợp và kiểm thử hồi quy Market Basket Analysis.

### Các file chính

- `src/lib/financial-analytics.ts`
- `src/app/api/analytics/route.ts`
- `src/app/api/analytics/drilldown/route.ts`
- `src/components/dashboard/admin-dashboard-client.tsx`
- `scripts/test-financial-analytics.ts`

### Kết quả trên dữ liệu mẫu

| Chỉ số | Giá trị |
|---|---:|
| Doanh thu | 818.490.000 VND |
| Giá vốn | 704.980.000 VND |
| Lợi nhuận gộp | 113.510.000 VND |
| Biên lợi nhuận | 13,87% |
| Số đơn hợp lệ | 25 |
| Số lượng sản phẩm đã bán | 149 |
| Giá trị đơn hàng trung bình | 32.739.600 VND |

### Kết quả kiểm thử

- Financial Analytics: 30/30 PASS.
- Market Basket regression: 12/12 PASS.
- TypeScript typecheck: PASS.
- ESLint: PASS.
- Kiểm thử tích hợp Dashboard: 8/8 PASS.
- Đối chiếu số liệu tài chính với dữ liệu mẫu MySQL.
- Không thay đổi dữ liệu database trong quá trình kiểm thử tự động.

### Quy ước và giới hạn

- Doanh thu và giá vốn được tính theo giá tại thời điểm đặt hàng.
- Loại trừ đơn hàng đã hủy và đơn hàng không có sản phẩm.
- Lợi nhuận được phân tích là lợi nhuận gộp, chưa trừ các chi phí vận hành.
- Doanh thu đơn hàng không đồng nghĩa với doanh thu đã thực thu.
- Biên lợi nhuận dự kiến của SKU được tính theo giá hiện tại.
- SKU không có doanh thu dương hiển thị N/A cho biên lợi nhuận thực tế.
- Tổng tỷ trọng doanh thu có thể chênh lệch nhỏ so với 100% do làm tròn.
- Cần tiếp tục hoàn thiện xử lý request Drill-down đồng thời và trạng thái lỗi riêng trong giai đoạn hoàn thiện Dashboard.

### Minh chứng

- [117 - Financial KPI baseline](images/117-financial-kpi-baseline.png)
- [118 - Category margin chart baseline](images/118-category-margin-chart-baseline.png)
- [119 - MySQL category analysis](images/119-financial-mysql-category-analysis.png)
- [120 - Financial category table](images/120-financial-category-table.png)
- [121 - Financial category chart](images/121-financial-category-chart.png)
- [122 - SKU drill-down](images/122-financial-sku-drilldown.png)
- [123 - Automated tests](images/123-financial-automated-tests.png)
- [124 - Financial KPI final](images/124-financial-kpi-final.png)

## Giai đoạn 5 – Build PC Conversion Funnel

**Ngày thực hiện:** 31/12/2026

**Trạng thái:** Hoàn thành triển khai và kiểm thử.

### 1. Công việc thực hiện

- Cải tiến Session Tracking với thời gian hết hạn phiên sau 30 phút không có hoạt động.
- Đồng bộ cơ chế ghi nhận UTM giữa Event Tracking và Checkout.
- Bổ sung sự kiện bắt đầu và hoàn thành cấu hình cho Build PC thủ công, tự động và AI Advisor.
- Xây dựng module `build-conversion.ts` để phân tích tỷ lệ chuyển đổi theo Session ID.
- Loại bỏ việc đếm trùng sự kiện và kiểm tra trình tự hành trình khách hàng.
- Tích hợp thuật toán vào API Analytics và KPI Conversion Rate.
- Cải tiến biểu đồ Funnel, tooltip, bảng thống kê tỷ lệ chuyển đổi và số phiên rời bỏ.
- Bổ sung trạng thái không có dữ liệu và chú thích phạm vi phân tích.

### 2. Kết quả thực hiện

| Giai đoạn | Số phiên |
|---|---:|
| Bắt đầu Build PC | 24 |
| Hoàn thành cấu hình | 16 |
| Thêm vào giỏ hàng | 13 |
| Bắt đầu thanh toán | 10 |
| Ghi nhận mua hàng | 8 |

- Tỷ lệ hoàn thành cấu hình: 66,67%.
- Tỷ lệ chuyển đổi tổng thể: 33,33%.
- Đối chiếu kết quả phân tích với MySQL.
- Kiểm thử tự động Build Conversion: 20/20 PASS.
- Kiểm thử hồi quy Market Basket và Financial Analytics: 42/42 PASS.
- Kiểm thử tích hợp Dashboard: 8/8 PASS.
- Kiểm tra Event Tracking thực tế từ Build PC đến Checkout.
- Xóa 11 bản ghi EventLog phục vụ kiểm thử và khôi phục Safe Update Mode.

### 3. Giới hạn hiện tại

- Funnel phản ánh hành vi theo phiên truy cập, không xác nhận tuyệt đối quan hệ giữa cấu hình PC và đơn hàng.
- Sự kiện purchase không đồng nghĩa với thanh toán thành công.
- Chưa kiểm thử toàn bộ luồng purchase thực tế và callback VNPay Sandbox trong giai đoạn này.
- Dữ liệu lịch sử thiếu metadata nguồn giỏ hàng vẫn được chấp nhận để đảm bảo tương thích.
- UTM được lưu theo tab trình duyệt.
- Thứ tự sự kiện dựa trên thời điểm lưu tại máy chủ.
- Cấu hình thủ công được xem là hoàn thành khi đủ tám khe linh kiện và tương thích; đây là quy ước phục vụ phân tích.

### 4. Minh chứng

- [126 – Đối chiếu Conversion Funnel với MySQL](images/126-build-conversion-mysql-validation.png)
- [127 – Kiểm thử Event Tracking và UTM](images/127-build-conversion-event-tracking.png)
- [128 – Kết quả kiểm thử tự động](images/128-build-conversion-automated-tests.png)
- [129 – Dashboard Conversion Funnel hoàn chỉnh](images/129-build-conversion-dashboard-final.png)

## Giai đoạn 6 — Hoàn thiện Dashboard và trải nghiệm quản trị

**Ngày thực hiện:** 01/01/2027

**Trạng thái:** Hoàn thành triển khai và kiểm thử Dashboard.

### 1. Công việc đã thực hiện

- Xây dựng thanh điều hướng Admin, hiển thị chức năng theo vai trò ADMIN và STAFF.
- Hoàn thiện bộ lọc thời gian, danh mục, UTM, Severity và cơ chế Cross-filter.
- Bổ sung hiển thị và xóa từng bộ lọc đang áp dụng.
- Cải thiện biểu đồ doanh thu theo nguồn UTM, bổ sung bảng phân tích doanh thu, lợi nhuận, biên lợi nhuận, số đơn hàng, AOV và tỷ trọng doanh thu.
- Cải thiện Security Dashboard, biểu đồ phân bố sự kiện bảo mật và bảng Security Log.
- Phân biệt số liệu thanh toán VNPay, trạng thái checksum được lưu trong cơ sở dữ liệu và số sự kiện checksum không hợp lệ.
- Bổ sung Loading, Error, Retry và Empty State.
- Sử dụng AbortController để hủy request phân tích cũ, hạn chế tình trạng dữ liệu trả về không đúng bộ lọc.
- Cải thiện SKU Drilldown, hủy request khi đóng hộp thoại hoặc chuyển danh mục.
- Kiểm tra giao diện Responsive trên Mobile, Tablet và Desktop.
- Khắc phục lỗi Blocking Route tại HomeCatalogContent bằng connection() của Next.js.

### 2. Các file chính được cập nhật

- `src/app/admin/layout.tsx`
- `src/app/api/analytics/route.ts`
- `src/components/dashboard/admin-dashboard-client.tsx`
- `src/app/page.tsx`

Thay đổi tại trang chủ là bản sửa lỗi phát hiện trong quá trình kiểm thử điều hướng, thuộc phạm vi mã nguồn dùng chung và cần được thông báo cho nhóm.

### 3. Kết quả kiểm thử

| Hạng mục | Kết quả |
|---|---:|
| Điều hướng ADMIN | 7/7 PASS |
| Điều hướng STAFF | 6/6 PASS |
| Bộ lọc và Cross-filter | 10/10 PASS |
| Phân tích UTM | 9/9 PASS |
| Bộ lọc Severity | 8/8 PASS |
| Security Dashboard | 12/12 PASS |
| Dashboard Loading, Error, Retry | 5/5 PASS |
| SKU Drilldown | 8/8 PASS |
| Responsive Mobile | 7/7 PASS |
| Responsive Tablet | 5/5 PASS |
| Responsive Desktop | 5/5 PASS |
| Kiểm thử tích hợp Dashboard | 14/14 PASS |
| Kiểm thử hồi quy Market Basket | 12/12 PASS |
| Kiểm thử hồi quy Financial Analytics | 30/30 PASS |
| Kiểm thử hồi quy Build PC Conversion | 20/20 PASS |
| **Tổng lượt kiểm thử** | **148/148 PASS** |

TypeScript Typecheck và ESLint đều thực hiện thành công.

Tổng kết quả bao gồm 86 lượt kiểm thử thủ công và 62 kiểm thử tự động hồi quy. Một số chức năng được kiểm tra lại trong nhiều nhóm kiểm thử.

### 4. Minh chứng

| STT | Nội dung | Minh chứng |
|---|---|---|
| 131 | Điều hướng ADMIN | [Ảnh 131](images/131-admin-navigation-admin.png) |
| 132 | Điều hướng STAFF | [Ảnh 132](images/132-admin-navigation-staff.png) |
| 133 | Dashboard Cross-filter | [Ảnh 133](images/133-dashboard-cross-filtering.png) |
| 134 | Đối chiếu UTM với MySQL | [Ảnh 134](images/134-utm-mysql-validation.png) |
| 135 | Giao diện phân tích UTM | [Ảnh 135](images/135-utm-analytics-final.png) |
| 136 | Đối chiếu Security Log | [Ảnh 136](images/136-security-log-mysql-validation.png) |
| 137 | Đối chiếu dữ liệu thanh toán | [Ảnh 137](images/137-payment-integrity-mysql-validation.png) |
| 138 | Security Dashboard hoàn chỉnh | [Ảnh 138](images/138-security-dashboard-final.png) |
| 139 | Dashboard Loading | [Ảnh 139](images/139-dashboard-loading.png) |
| 140 | Dashboard Error và Retry | [Ảnh 140](images/140-dashboard-error-retry.png) |
| 141 | SKU Drilldown Error và Retry | [Ảnh 141](images/141-sku-drilldown-error-retry.png) |
| 142 | Responsive Mobile | [Ảnh 142](images/142-dashboard-responsive-mobile.png) |
| 143 | Responsive Tablet | [Ảnh 143](images/143-dashboard-responsive-tablet.png) |
| 144 | Kiểm thử hồi quy | [Ảnh 144](images/144-dashboard-regression-tests.png) |
| 145 | Dashboard hoàn chỉnh | [Ảnh 145](images/145-dashboard-integration-final.png) |
| 146 | Commit và push giai đoạn 6 | [Ảnh 146](images/146-dashboard-commit-push.png) |

### 5. Kết luận

Hoàn thành các chức năng phân tích và cải thiện trải nghiệm sử dụng Dashboard theo phạm vi giai đoạn 6. Các kiểm thử thủ công và kiểm thử hồi quy đã thực hiện đều đạt kết quả mong đợi.

Chưa thực hiện production build và kiểm thử tích hợp toàn hệ thống trong giai đoạn này. Các nội dung đó sẽ được thực hiện ở giai đoạn 7.

## Giai đoạn 7 – Kiểm thử tích hợp, bảo mật và Production Build

**Trạng thái:** Hoàn thành kiểm thử, chuẩn bị commit và push.

### Công việc thực hiện

- Kiểm tra môi trường phát triển, Git và dữ liệu MySQL.
- Kiểm thử phân quyền ADMIN, STAFF, CUSTOMER và Guest.
- Khắc phục lỗi API trả về HTML thay vì JSON khi truy cập trái quyền.
- Bổ sung escape HTML cho trang thông báo từ chối truy cập.
- Kiểm thử Authentication, Authorization, CSRF, Validation và Rate Limit.
- Xây dựng các script kiểm thử CSRF và Rate Limit.
- Kiểm thử tích hợp 6 luồng nghiệp vụ thuộc phạm vi SV3.
- Đối chiếu dữ liệu Dashboard với kết quả truy vấn MySQL.
- Kiểm tra tính toàn vẹn dữ liệu và số lượng bản ghi nghiệp vụ.
- Chạy kiểm thử hồi quy, Verify System, Typecheck và Lint.
- Build dự án và kiểm thử ứng dụng ở chế độ production trên localhost.
- Rà soát các giới hạn kỹ thuật trước khi bàn giao.

### Kết quả kiểm thử

| Hạng mục | Kết quả |
|---|---|
| RBAC | 22/22 PASS |
| Bảo mật API | 45/45 PASS |
| Tích hợp nghiệp vụ | 6/6 luồng PASS |
| Toàn vẹn dữ liệu | 7/7 PASS |
| Kiểm thử hồi quy tự động | 85/85 PASS |
| Verify System | 12/12 PASS |
| Typecheck | PASS |
| Lint | PASS |
| Production Build | PASS |
| Production Smoke Test | 12/12 PASS |

Các kết quả hồi quy có bao gồm những ca kiểm thử đã thực hiện trước đó, không cộng trùng thành số lượng ca kiểm thử mới.

### Kết quả dữ liệu

- Product: 64 bản ghi.
- Order: 30 bản ghi.
- OrderItem: 177 bản ghi.
- Payment: 30 bản ghi.
- EventLog và SecurityLog tăng theo hoạt động kiểm thử.
- Không phát hiện dữ liệu mồ côi hoặc giá trị bất hợp lệ trong phạm vi các truy vấn kiểm tra.

### Giới hạn và hướng phát triển

- Chưa kiểm thử tải lớn hoặc triển khai trên hosting thực tế.
- Chưa kiểm thử Upstash Redis và giao dịch VNPay thực tế.
- Kiểm thử CSRF chưa bao phủ đầy đủ HTTP end-to-end.
- Build PC Conversion dựa trên session và sự kiện theo dõi.
- Financial Analytics phản ánh lợi nhuận gộp, chưa phải lợi nhuận ròng.
- Các vấn đề tiềm ẩn thuộc API backend dùng chung cần phối hợp với thành viên phụ trách.

### Minh chứng

Ảnh minh chứng được lưu trong thư mục `docs/sv3/images/`, từ ảnh 147 đến ảnh 160.