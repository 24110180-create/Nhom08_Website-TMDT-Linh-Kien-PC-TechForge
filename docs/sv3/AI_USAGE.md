# KHAI BÁO SỬ DỤNG AI – SV3

## 1. Thông tin chung

- **Dự án:** TechForge PC.
- **Vai trò:** SV3 – Data & BI Dashboard.
- **Công cụ AI sử dụng:** ChatGPT.
- **Mục đích:** Hỗ trợ tham khảo giải pháp kỹ thuật, triển khai chức năng, xử lý lỗi và kiểm thử hệ thống.

## 2. Nhật ký sử dụng AI

### Ngày 29/12/2026 – Quản lý sản phẩm

| Nội dung | Phạm vi hỗ trợ của AI |
|---|---|
| Phân tích yêu cầu | Hỗ trợ phân tích nhiệm vụ và lập kế hoạch triển khai. |
| Rà soát mã nguồn | Hỗ trợ đọc hiểu cấu trúc dự án và các thành phần hiện có. |
| Xây dựng API | Đề xuất giải pháp và hỗ trợ viết mã nguồn CRUD, validation và phân quyền. |
| Xây dựng giao diện | Hỗ trợ thiết kế và viết mã nguồn bảng quản lý, bộ lọc và biểu mẫu sản phẩm. |
| Xử lý lỗi | Hỗ trợ phân tích lỗi TypeScript, thư viện giao diện và xác thực API. |
| Kiểm thử | Đề xuất kịch bản kiểm thử chức năng, phân quyền và truy vấn đối chiếu MySQL. |
| Quản lý mã nguồn | Hướng dẫn thao tác Git, tổ chức tài liệu và ghi nhận commit. |

## 3. Trách nhiệm của sinh viên

- Trực tiếp thiết lập môi trường phát triển và cấu hình cơ sở dữ liệu.
- Triển khai mã nguồn được hỗ trợ vào dự án.
- Thực hiện kiểm thử trên môi trường local và đối chiếu kết quả.
- Thu thập ảnh minh chứng trong quá trình thực hiện.
- Quản lý mã nguồn trên nhánh cá nhân và thực hiện commit.
- Chịu trách nhiệm rà soát, hiểu và giải thích mã nguồn thuộc phạm vi công việc được giao.

## 4. Nguyên tắc sử dụng AI

- Sử dụng AI như công cụ hỗ trợ học tập và phát triển phần mềm.
- Kiểm tra tính phù hợp của giải pháp với yêu cầu và kiến trúc dự án.
- Không xem kết quả do AI cung cấp là mặc nhiên chính xác.
- Không đưa thông tin xác thực, mật khẩu hoặc khóa bí mật vào mã nguồn công khai.
- Chịu trách nhiệm đối với sản phẩm và kết quả cuối cùng.

## 5. Kết luận

ChatGPT được sử dụng để hỗ trợ quá trình phân tích, xây dựng mã nguồn, xử lý lỗi và kiểm thử. Sinh viên trực tiếp thực hiện các thao tác triển khai, kiểm tra kết quả và quản lý phiên bản trên dự án TechForge PC.

Nhật ký này sẽ được cập nhật theo các hạng mục tiếp theo của SV3.


## Giai đoạn 2 – Quản lý đơn hàng

### 1. Công cụ AI sử dụng

- Công cụ: ChatGPT.
- Thời gian: 29/12/2026 – 30/12/2026.
- Mục đích: Hỗ trợ phát triển, kiểm thử và hoàn thiện chức năng quản lý đơn hàng.

### 2. Nội dung được AI hỗ trợ

- Phân tích cấu trúc cơ sở dữ liệu và yêu cầu nghiệp vụ.
- Đề xuất và cung cấp mã nguồn API quản lý đơn hàng.
- Hỗ trợ xây dựng giao diện danh sách và chi tiết đơn hàng.
- Xây dựng quy tắc chuyển trạng thái và kiểm tra điều kiện thanh toán.
- Hướng dẫn tính toán doanh thu, giá vốn và lợi nhuận gộp.
- Đề xuất các trường hợp kiểm thử API, giao diện và phân quyền.
- Hỗ trợ viết truy vấn SQL để đối chiếu và dọn dữ liệu kiểm thử.
- Hỗ trợ phát hiện, phân tích và khắc phục lỗi.
- Hỗ trợ tổng hợp worklog và tài liệu kiểm thử.

### 3. Quá trình kiểm tra và hiệu chỉnh

- Sinh viên trực tiếp thao tác trên VS Code, trình duyệt và MySQL Workbench.
- Kiểm tra mã nguồn được AI đề xuất trong môi trường dự án.
- Thực hiện kiểm thử chức năng và lưu ảnh minh chứng.
- Phát hiện lỗi phân quyền RBAC trong mã nguồn do AI đề xuất, liên quan đến việc xử lý sai giá trị trả về của requireRoleWithAudit.
- Đối chiếu mã nguồn xác thực thực tế, sửa điều kiện kiểm tra phân quyền và thực hiện kiểm thử hồi quy.
- Khắc phục lỗi xử lý cấu trúc JSON trong giao diện chi tiết đơn hàng.
- Kiểm tra và dọn dữ liệu giả lập sau khi hoàn thành kiểm thử.

### 4. Phạm vi và trách nhiệm

AI được sử dụng để hỗ trợ phân tích, cung cấp mã nguồn, hướng dẫn triển khai, xử lý lỗi và soạn tài liệu. Sinh viên trực tiếp tích hợp mã nguồn, thực hiện kiểm thử, kiểm tra kết quả và chịu trách nhiệm đối với phần công việc được phân công.

Các đề xuất của AI được kiểm tra trong môi trường dự án trước khi đưa vào nhánh phát triển. Kết quả kiểm thử và minh chứng được thu thập từ môi trường thực hành của sinh viên.

## Giai đoạn 3 – Market Basket Analysis (31/12/2026)

**Công cụ AI sử dụng:** ChatGPT (OpenAI).

### Nội dung được AI hỗ trợ

- Phân tích mã nguồn Analytics API và Dashboard hiện có.
- Đề xuất phương pháp phân tích các cặp linh kiện thường được mua cùng nhau.
- Giải thích công thức Support, Confidence và Lift.
- Hỗ trợ xây dựng truy vấn SQL để đối chiếu kết quả phân tích.
- Hỗ trợ viết mã nguồn module Market Basket và tích hợp vào API Analytics.
- Hỗ trợ cải tiến Network Graph, tooltip và bảng xếp hạng.
- Hỗ trợ xây dựng các trường hợp kiểm thử tự động và thủ công.
- Hỗ trợ xử lý trạng thái dữ liệu rỗng và kiểm tra bộ lọc.
- Hỗ trợ tổng hợp tài liệu và minh chứng thực hiện.

### Công việc sinh viên trực tiếp thực hiện

- Khảo sát mã nguồn và cung cấp thông tin cấu trúc dự án.
- Tích hợp mã nguồn vào dự án trên nhánh cá nhân.
- Thực hiện các truy vấn kiểm tra bằng MySQL Workbench.
- Chạy ứng dụng và kiểm tra dữ liệu trả về từ API.
- Đối chiếu các chỉ số phân tích giữa MySQL, API và Dashboard.
- Kiểm tra tương tác biểu đồ, bảng xếp hạng và các bộ lọc.
- Thực thi các lệnh kiểm thử tự động, TypeScript và ESLint.
- Thu thập, lưu trữ ảnh minh chứng và cập nhật tài liệu tiến độ.

### Phạm vi và trách nhiệm

AI được sử dụng để tham khảo phương pháp, hỗ trợ xây dựng mã nguồn, giải thích thuật toán và hướng dẫn kiểm thử. Sinh viên trực tiếp tích hợp, vận hành và kiểm tra kết quả trên môi trường phát triển cá nhân, đồng thời chịu trách nhiệm rà soát và giải thích phần chức năng được triển khai.


## Giai đoạn 4 — Financial Analytics

### Công cụ AI sử dụng

- ChatGPT.

### Nội dung AI hỗ trợ

- Phân tích yêu cầu và đề xuất phương pháp tính toán các chỉ số tài chính.
- Hỗ trợ xây dựng câu truy vấn SQL để đối chiếu dữ liệu.
- Hỗ trợ viết module financial-analytics.ts.
- Hướng dẫn cải tiến API Analytics và API Drill-down SKU.
- Hỗ trợ xây dựng biểu đồ, bảng phân tích tài chính và giao diện chi tiết SKU.
- Hỗ trợ phân tích và xử lý lỗi TypeScript trong quá trình tích hợp.
- Hỗ trợ viết bộ kiểm thử tự động gồm 30 trường hợp.
- Hỗ trợ xây dựng checklist kiểm thử và tài liệu kỹ thuật.

### Công việc sinh viên trực tiếp thực hiện

- Rà soát và tích hợp mã nguồn vào dự án.
- Thực hiện truy vấn SQL trên MySQL Workbench.
- Kiểm tra và điều chỉnh mã nguồn theo cấu trúc dự án.
- Chạy kiểm thử tự động, typecheck và ESLint.
- Kiểm tra các chỉ số tài chính trên Dashboard.
- Kiểm tra bộ lọc thời gian, danh mục và UTM.
- Kiểm tra giao diện Drill-down SKU.
- Thu thập và lưu trữ ảnh minh chứng.
- Quản lý mã nguồn trên nhánh feat/sv3-data-bi.

### Kiểm chứng kết quả

- Bộ kiểm thử Financial Analytics đạt 30/30 PASS.
- Kiểm thử hồi quy Market Basket đạt 12/12 PASS.
- Kiểm thử tích hợp Dashboard đạt 8/8 PASS.
- Đối chiếu các chỉ số tài chính với dữ liệu MySQL.
- Kiểm tra tính nhất quán giữa KPI, bảng danh mục và chi tiết SKU.

### Trách nhiệm sử dụng AI

AI hỗ trợ phân tích, đề xuất giải pháp, viết mã nguồn và
xây dựng bộ kiểm thử. Sinh viên trực tiếp tích hợp, chạy,
kiểm tra và xác nhận kết quả trên môi trường dự án.

Sinh viên chịu trách nhiệm về mã nguồn được sử dụng,
tính chính xác của kết quả và nội dung báo cáo.

## Giai đoạn 5 – Build PC Conversion Funnel

**Ngày sử dụng AI:** 31/12/2026

**Công cụ:** ChatGPT.

### 1. Nội dung sử dụng AI hỗ trợ

- Phân tích mã nguồn Event Tracking, Build PC Studio, Checkout và API Analytics.
- Đề xuất cải tiến quản lý Session ID và ghi nhận nguồn UTM.
- Hỗ trợ xây dựng mã nguồn thuật toán Conversion Funnel theo phiên truy cập.
- Hỗ trợ tích hợp thuật toán vào API Analytics và cải tiến giao diện Dashboard.
- Hỗ trợ xây dựng 20 trường hợp kiểm thử tự động và câu truy vấn SQL đối chiếu kết quả.
- Phân tích kết quả Event Tracking thực tế, hỗ trợ xử lý vấn đề UTM và lỗi MySQL Safe Update Mode.
- Hỗ trợ tổng hợp tài liệu kỹ thuật và minh chứng thực hiện.

### 2. Công việc sinh viên trực tiếp thực hiện

- Đọc, chỉnh sửa và tích hợp mã nguồn vào nhánh `feat/sv3-data-bi`.
- Thực hiện kiểm tra TypeScript, ESLint và các bộ kiểm thử tự động.
- Thao tác trực tiếp trên website để kiểm tra hành trình Build PC đến Checkout.
- Thực hiện truy vấn MySQL để đối chiếu dữ liệu và kiểm tra Session ID, UTM.
- Dọn dữ liệu kiểm thử, kiểm tra khôi phục Safe Update Mode.
- Kiểm tra giao diện Dashboard và các chức năng phân tích đã triển khai trước đó.
- Thu thập, lưu trữ ảnh minh chứng và cập nhật tài liệu dự án.

### 3. Kiểm chứng và trách nhiệm

Sinh viên trực tiếp tích hợp, kiểm tra và đánh giá kết quả của mã nguồn được AI hỗ trợ xây dựng. Kết quả được kiểm chứng thông qua kiểm thử tự động, thao tác thực tế trên website và đối chiếu dữ liệu MySQL.

Các giới hạn của thuật toán và những trường hợp chưa được kiểm thử đầy đủ được ghi nhận trong WORKLOG và TEST_REPORT.

## Giai đoạn 6 — Hoàn thiện Dashboard và trải nghiệm quản trị

**Ngày sử dụng:** 01/01/2027

**Công cụ AI:** ChatGPT.

### 1. Mục đích sử dụng AI

- Tham khảo phương án xây dựng thanh điều hướng quản trị theo vai trò ADMIN và STAFF.
- Hỗ trợ xây dựng và chỉnh sửa mã nguồn Dashboard, bộ lọc và Cross-filter.
- Hỗ trợ cải thiện biểu đồ ECharts, bảng phân tích UTM và Security Dashboard.
- Hỗ trợ xây dựng truy vấn SQL để đối chiếu số liệu phân tích với MySQL.
- Phân tích và đề xuất cách sử dụng AbortController để xử lý request đồng thời.
- Hỗ trợ triển khai các trạng thái Loading, Error, Retry và Empty State.
- Phân tích lỗi Blocking Route của Next.js và đề xuất phương án khắc phục.
- Hỗ trợ xây dựng checklist kiểm thử chức năng, Responsive và kiểm thử hồi quy.
- Hỗ trợ tổng hợp Worklog và tài liệu kiểm thử.

### 2. Phần công việc sinh viên trực tiếp thực hiện

- Cung cấp mã nguồn hiện tại và thông tin lỗi thực tế để AI hỗ trợ phân tích.
- Tích hợp, chỉnh sửa và lưu mã nguồn trong VS Code.
- Chạy ứng dụng trên môi trường local và kiểm tra các chức năng.
- Thực hiện truy vấn SQL bằng MySQL Workbench để đối chiếu số liệu.
- Kiểm tra quyền truy cập và điều hướng của ADMIN, STAFF.
- Sử dụng DevTools để mô phỏng mạng chậm, mất kết nối và kiểm tra cơ chế khôi phục.
- Kiểm tra giao diện trên các kích thước màn hình Mobile, Tablet và Desktop.
- Chạy Typecheck, ESLint và các bộ kiểm thử tự động hồi quy.
- Thu thập, lưu trữ ảnh minh chứng và xác nhận kết quả kiểm thử.

### 3. Kết quả và mức độ sử dụng AI

AI tham gia hỗ trợ đáng kể trong việc đề xuất giải pháp, sinh và chỉnh sửa mã nguồn, phân tích lỗi, xây dựng truy vấn SQL và hướng dẫn kiểm thử.

Sinh viên trực tiếp tích hợp mã nguồn, vận hành ứng dụng, thực hiện kiểm thử, đối chiếu dữ liệu và xác nhận kết quả trên môi trường thực tế.

Các nội dung do AI đề xuất được kiểm tra thông qua quá trình triển khai và kiểm thử. Kết quả kiểm thử được ghi nhận trong WORKLOG.md, TEST_REPORT.md và thư mục ảnh minh chứng.

### 4. Giới hạn

- Chưa thực hiện production build trong giai đoạn này.
- Kiểm thử Responsive được thực hiện bằng chế độ giả lập kích thước màn hình của trình duyệt, chưa kiểm tra trên nhiều thiết bị vật lý.
- Số liệu checksum phản ánh trạng thái lưu trong cơ sở dữ liệu và nhật ký bảo mật, không thay thế việc xác minh giao dịch VNPay thực tế.
- Kiểm thử tích hợp toàn hệ thống sẽ được tiếp tục ở giai đoạn 7.

## Giai đoạn 7 – Kiểm thử tích hợp, bảo mật và Production Build

**Công cụ AI sử dụng:** ChatGPT.

### Nội dung AI hỗ trợ

- Đề xuất kế hoạch kiểm thử tích hợp và kiểm thử bảo mật hệ thống.
- Hỗ trợ phân tích nguyên nhân API trả về HTML thay vì JSON khi truy cập trái quyền.
- Đề xuất mã nguồn sửa lỗi RBAC và escape HTML.
- Hỗ trợ xây dựng các script kiểm thử CSRF, CSRF Integration và Rate Limit.
- Hỗ trợ xây dựng câu truy vấn SQL đối chiếu dữ liệu và kiểm tra tính toàn vẹn cơ sở dữ liệu.
- Hướng dẫn kiểm thử phân quyền, kiểm tra API và đối chiếu kết quả Dashboard.
- Hướng dẫn chạy kiểm thử hồi quy, Verify System, Typecheck, Lint và Production Build.
- Hỗ trợ xác định các giới hạn kỹ thuật và tổng hợp tài liệu kiểm thử.

### Nội dung sinh viên trực tiếp thực hiện

- Kiểm tra và áp dụng mã nguồn được đề xuất vào dự án.
- Thực hiện chỉnh sửa mã nguồn trên nhánh cá nhân.
- Trực tiếp chạy các script kiểm thử và kiểm tra kết quả trên terminal.
- Kiểm thử các vai trò người dùng và chức năng trên trình duyệt.
- Thực hiện truy vấn SQL bằng MySQL Workbench và đối chiếu kết quả.
- Kiểm tra tính nhất quán của dữ liệu trước và sau kiểm thử.
- Thực hiện Production Build và kiểm thử ứng dụng ở chế độ production trên localhost.
- Thu thập ảnh minh chứng và cập nhật tài liệu dự án.

### Đánh giá việc sử dụng AI

AI được sử dụng để hỗ trợ phân tích lỗi, đề xuất giải pháp, xây dựng mã nguồn kiểm thử và tổng hợp tài liệu. Sinh viên trực tiếp áp dụng, thực thi và kiểm tra kết quả trên môi trường phát triển của dự án.

Các kết quả kiểm thử được ghi nhận dựa trên quá trình thực hiện thực tế. Những chức năng và môi trường chưa được kiểm thử đầy đủ được ghi rõ trong báo cáo, không sử dụng kết quả giả định để thay thế kết quả thực nghiệm.

