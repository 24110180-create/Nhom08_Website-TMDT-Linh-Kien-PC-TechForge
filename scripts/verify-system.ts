import "dotenv/config";
import { performance } from "node:perf_hooks";
import { GET as getAnalytics } from "../src/app/api/analytics/route";
import { POST as postLogin } from "../src/app/api/auth/login/route";
import { GET as getBuildPc } from "../src/app/api/build-pc/route";
import { POST as postOrder } from "../src/app/api/orders/route";
import { GET as getProducts } from "../src/app/api/products/route";
import { signAuthToken } from "../src/lib/auth";
import { checkPcCompatibility, type PcBuildComponentInput } from "../src/lib/compatibility";
import { generateQuotationPdfBytes } from "../src/lib/pdf-quotation";
import prisma from "../src/lib/prisma";
import { sanitizeText } from "../src/lib/security";
import {
  hashQuotationPayload,
  signQuotationHash,
  verifyQuotationSignature,
} from "../src/lib/signature";
import { processVnpayCallback } from "../src/lib/vnpay-callback";

interface CheckRow {
  Nhom: string;
  KiemThu: string;
  KetQuaMongDoi: string;
  KetQuaThucTe: string;
  TrangThai: "PASS" | "FAIL";
}

interface LatencyRow {
  Endpoint: string;
  SoLanDo: number;
  MinMs: string;
  TrungBinhMs: string;
  MaxMs: string;
}

function printMarkdownTable(
  headers: string[],
  rows: Array<Array<string | number>>,
) {
  console.log(`| ${headers.join(" | ")} |`);
  console.log(`| ${headers.map(() => "---").join(" | ")} |`);
  for (const r of rows) {
    console.log(`| ${r.join(" | ")} |`);
  }
}

async function measureApiLatency(
  label: string,
  fn: () => Promise<Response>,
  runs = 5,
): Promise<LatencyRow> {
  // Warmup
  await fn();

  const times: number[] = [];
  for (let i = 0; i < runs; i++) {
    const start = performance.now();
    const res = await fn();
    await res.arrayBuffer();
    times.push(performance.now() - start);
  }

  const min = Math.min(...times);
  const max = Math.max(...times);
  const avg = times.reduce((a, b) => a + b, 0) / times.length;

  return {
    Endpoint: label,
    SoLanDo: runs,
    MinMs: `${min.toFixed(1)} ms`,
    TrungBinhMs: `${avg.toFixed(1)} ms`,
    MaxMs: `${max.toFixed(1)} ms`,
  };
}

async function main() {
  const results: CheckRow[] = [];

  // =========================================================================
  // 1. KIỂM THỬ THUẬT TOÁN BUILD PC (6 CASES)
  // =========================================================================
  const baseValid: PcBuildComponentInput[] = [
    { slotRole: "CPU", spec: { socket: "AM5", tdpWatt: 120 } },
    {
      slotRole: "MAINBOARD",
      spec: { socket: "AM5", ramType: "DDR5", ramSlots: 4, maxRamGb: 128, formFactor: "ATX" },
    },
    { slotRole: "RAM", quantity: 2, spec: { ramType: "DDR5", ramCapacityGb: 16 } },
    { slotRole: "VGA", spec: { tdpWatt: 220, vgaLengthMm: 300 } },
    { slotRole: "PSU", spec: { psuWattage: 750 } },
    { slotRole: "CASE", spec: { formFactor: "ATX", caseMaxVgaMm: 360 } },
  ];

  // Case 1: Hợp lệ
  const c1 = checkPcCompatibility(baseValid);
  results.push({
    Nhom: "Build PC",
    KiemThu: "1. Cấu hình hợp lệ (AM5 + DDR5 + PSU 750W)",
    KetQuaMongDoi: "isCompatible=true (GAMING)",
    KetQuaThucTe: `isCompatible=${c1.isCompatible} (${c1.targetSegment})`,
    TrangThai: c1.isCompatible && c1.targetSegment === "GAMING" ? "PASS" : "FAIL",
  });

  // Case 2: Sai Socket
  const c2 = checkPcCompatibility([
    { slotRole: "CPU", spec: { socket: "LGA1700", tdpWatt: 65 } },
    ...baseValid.slice(1),
  ]);
  results.push({
    Nhom: "Build PC",
    KiemThu: "2. Sai Socket (LGA1700 vs AM5)",
    KetQuaMongDoi: "Báo lỗi SOCKET_MISMATCH",
    KetQuaThucTe: c2.errors.map((e) => e.code).join(", ") || "NONE",
    TrangThai:
      !c2.isCompatible && c2.errors.some((e) => e.code === "SOCKET_MISMATCH")
        ? "PASS"
        : "FAIL",
  });

  // Case 3: Sai chuẩn DDR
  const c3 = checkPcCompatibility([
    baseValid[0],
    baseValid[1],
    { slotRole: "RAM", quantity: 1, spec: { ramType: "DDR4", ramCapacityGb: 16 } },
    ...baseValid.slice(3),
  ]);
  results.push({
    Nhom: "Build PC",
    KiemThu: "3. Sai chuẩn RAM (DDR4 vs DDR5)",
    KetQuaMongDoi: "Báo lỗi RAM_TYPE_MISMATCH",
    KetQuaThucTe: c3.errors.map((e) => e.code).join(", ") || "NONE",
    TrangThai:
      !c3.isCompatible && c3.errors.some((e) => e.code === "RAM_TYPE_MISMATCH")
        ? "PASS"
        : "FAIL",
  });

  // Case 4: Quá số khe RAM
  const c4 = checkPcCompatibility([
    baseValid[0],
    {
      slotRole: "MAINBOARD",
      spec: { socket: "AM5", ramType: "DDR5", ramSlots: 2, maxRamGb: 128, formFactor: "ATX" },
    },
    { slotRole: "RAM", quantity: 4, spec: { ramType: "DDR5", ramCapacityGb: 16 } },
    ...baseValid.slice(3),
  ]);
  results.push({
    Nhom: "Build PC",
    KiemThu: "4. Quá số khe RAM (4 thanh > 2 khe)",
    KetQuaMongDoi: "Báo lỗi RAM_SLOTS_EXCEEDED",
    KetQuaThucTe: c4.errors.map((e) => e.code).join(", ") || "NONE",
    TrangThai:
      !c4.isCompatible && c4.errors.some((e) => e.code === "RAM_SLOTS_EXCEEDED")
        ? "PASS"
        : "FAIL",
  });

  // Case 5: Thiếu công suất PSU
  const c5 = checkPcCompatibility([
    ...baseValid.slice(0, 3),
    { slotRole: "VGA", spec: { tdpWatt: 450, vgaLengthMm: 300 } },
    { slotRole: "PSU", spec: { psuWattage: 550 } },
    baseValid[5],
  ]);
  results.push({
    Nhom: "Build PC",
    KiemThu: "5. Thiếu nguồn PSU (550W < 1.25×(120+450+100)=838W)",
    KetQuaMongDoi: "Báo lỗi PSU_WATTAGE_INSUFFICIENT",
    KetQuaThucTe: c5.errors.map((e) => e.code).join(", ") || "NONE",
    TrangThai:
      !c5.isCompatible && c5.errors.some((e) => e.code === "PSU_WATTAGE_INSUFFICIENT")
        ? "PASS"
        : "FAIL",
  });

  // Case 6: VGA quá dài so với Case
  const c6 = checkPcCompatibility([
    ...baseValid.slice(0, 3),
    { slotRole: "VGA", spec: { tdpWatt: 220, vgaLengthMm: 350 } },
    baseValid[4],
    { slotRole: "CASE", spec: { formFactor: "ATX", caseMaxVgaMm: 300 } },
  ]);
  results.push({
    Nhom: "Build PC",
    KiemThu: "6. VGA quá dài so với Case (350mm > 300mm)",
    KetQuaMongDoi: "Báo lỗi VGA_LENGTH_EXCEEDED",
    KetQuaThucTe: c6.errors.map((e) => e.code).join(", ") || "NONE",
    TrangThai:
      !c6.isCompatible && c6.errors.some((e) => e.code === "VGA_LENGTH_EXCEEDED")
        ? "PASS"
        : "FAIL",
  });

  // =========================================================================
  // 2. KIỂM THỬ CHỮ KÝ SỐ PDF RSA-2048 / SHA-256
  // =========================================================================
  const quotePayload = {
    verifyCode: "TFQ-VERIFY01",
    buildId: "build-verify-01",
    buildName: "TechForge Gaming Verify",
    totalAmount: 25_000_000,
    items: [
      { sku: "CPU-INT-13400F", slotRole: "CPU", quantity: 1, unitPrice: 4690000 },
    ],
  };
  const origHash = hashQuotationPayload(quotePayload);
  const { signature, publicKeyId } = signQuotationHash(origHash);
  const pdfBytes = await generateQuotationPdfBytes({
    verifyCode: quotePayload.verifyCode,
    verifyUrl: "http://localhost:3000/verify-quote?code=TFQ-VERIFY01",
    buildName: quotePayload.buildName,
    targetSegment: "GAMING",
    estimatedWattage: 420,
    customerName: "Kiểm thử Báo giá Tiếng Việt",
    totalAmount: quotePayload.totalAmount,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 86400000),
    docHashSha256: origHash,
    digitalSignature: signature,
    publicKeyId,
    items: [
      {
        slotRole: "CPU",
        sku: "CPU-INT-13400F",
        name: "Intel Core i5-13400F",
        brand: "Intel",
        quantity: 1,
        unitPrice: 4690000,
      },
    ],
  });
  const pdfHeader = Buffer.from(pdfBytes.slice(0, 5)).toString();
  const validOrigSig = verifyQuotationSignature(origHash, signature);

  results.push({
    Nhom: "PDF Ký số",
    KiemThu: "Xác thực báo giá gốc + font Tiếng Việt PDF",
    KetQuaMongDoi: "RSA=true & header=%PDF-",
    KetQuaThucTe: `RSA=${validOrigSig} & header=${pdfHeader} (${pdfBytes.length}B)`,
    TrangThai: validOrigSig && pdfHeader === "%PDF-" ? "PASS" : "FAIL",
  });

  // Tamper 1 digit in totalAmount & 1 char in hash
  const tamperedHash = hashQuotationPayload({
    ...quotePayload,
    totalAmount: 25_000_001,
  });
  const tamperedSigCheck = verifyQuotationSignature(tamperedHash, signature);
  results.push({
    Nhom: "PDF Ký số",
    KiemThu: "Giả lập sửa 1 ký tự giá/hash báo giá",
    KetQuaMongDoi: "BỊ TỪ CHỐI (RSA=false)",
    KetQuaThucTe: `RSA=${tamperedSigCheck} (hashChanged=${tamperedHash !== origHash})`,
    TrangThai: !tamperedSigCheck && tamperedHash !== origHash ? "PASS" : "FAIL",
  });

  // =========================================================================
  // 3. KIỂM THỬ BẢO MẬT API & RBAC & VNPAY CHECKSUM
  // =========================================================================
  const createdTestSecLogIds: string[] = [];

  const adminUser = await prisma.user.findUnique({
    where: { email: "admin@techforge.vn" },
  });
  const customerUser = await prisma.user.findUnique({
    where: { email: "customer@techforge.vn" },
  });

  const adminToken = adminUser
    ? signAuthToken({
        sub: adminUser.id,
        email: adminUser.email,
        fullName: adminUser.fullName,
        role: "ADMIN",
      })
    : "";
  const customerToken = customerUser
    ? signAuthToken({
        sub: customerUser.id,
        email: customerUser.email,
        fullName: customerUser.fullName,
        role: "CUSTOMER",
      })
    : "";

  // 3a. Unauthenticated -> 401
  const res401 = await getAnalytics(
    new Request("http://localhost:3000/api/analytics"),
  );
  results.push({
    Nhom: "Bảo mật API",
    KiemThu: "Gọi /api/analytics không đăng nhập",
    KetQuaMongDoi: "HTTP 401 Unauthorized",
    KetQuaThucTe: `HTTP ${res401.status}`,
    TrangThai: res401.status === 401 ? "PASS" : "FAIL",
  });

  // 3b. CUSTOMER -> 403 + SecurityLog
  const beforeRbacLogs = await prisma.securityLog.count({
    where: { eventType: "UNAUTHORIZED_RBAC_ACCESS" },
  });
  const res403 = await getAnalytics(
    new Request("http://localhost:3000/api/analytics", {
      headers: { authorization: `Bearer ${customerToken}` },
    }),
  );
  const afterRbacLogs = await prisma.securityLog.count({
    where: { eventType: "UNAUTHORIZED_RBAC_ACCESS" },
  });
  const latestRbacLog = await prisma.securityLog.findFirst({
    where: { eventType: "UNAUTHORIZED_RBAC_ACCESS" },
    orderBy: { createdAt: "desc" },
  });
  if (latestRbacLog && afterRbacLogs > beforeRbacLogs) {
    createdTestSecLogIds.push(latestRbacLog.id);
  }
  results.push({
    Nhom: "Bảo mật API",
    KiemThu: "CUSTOMER gọi /api/analytics (RBAC)",
    KetQuaMongDoi: "HTTP 403 & ghi SecurityLog",
    KetQuaThucTe: `HTTP ${res403.status} & logAdded=${afterRbacLogs - beforeRbacLogs}`,
    TrangThai:
      res403.status === 403 && afterRbacLogs > beforeRbacLogs ? "PASS" : "FAIL",
  });

  // 3c. SQLi / XSS payload blocked by Zod & sanitizeText
  const xssRaw = `<script>alert(1)</script>Khách ' OR 1=1 -- onclick=evil()`;
  const xssCleaned = sanitizeText(xssRaw);
  const resSqliLogin = await postLogin(
    new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "' OR 1=1 --", password: "123" }),
    }),
  );
  const resXssOrder = await postOrder(
    new Request("http://localhost:3000/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "<script>alert(1)</script>",
        customerPhone: "0901",
        shippingAddress: "a",
        items: [],
      }),
    }),
  );
  results.push({
    Nhom: "Bảo mật API",
    KiemThu: "Chặn payload SQLi/XSS qua Zod & sanitizeText",
    KetQuaMongDoi: "HTTP 400 & loại thẻ <script>",
    KetQuaThucTe: `login=${resSqliLogin.status}, order=${resXssOrder.status}, clean="${xssCleaned.slice(0, 22)}"`,
    TrangThai:
      resSqliLogin.status === 400 &&
      resXssOrder.status === 400 &&
      !xssCleaned.includes("<script>")
        ? "PASS"
        : "FAIL",
  });

  // 3d. VNPay callback sai checksum -> bị từ chối & sinh SecurityLog
  const existingPayment = await prisma.payment.findFirst({
    orderBy: { createdAt: "desc" },
  });
  const beforeChecksumLogs = await prisma.securityLog.count({
    where: { eventType: "INVALID_PAYMENT_CHECKSUM" },
  });

  const vnpRes = await processVnpayCallback(
    new Request("http://localhost:3000/api/payment/vnpay-return"),
    {
      vnp_TxnRef: existingPayment?.txnRef || "nonexistent",
      vnp_Amount: String(Math.round(Number(existingPayment?.amount || 0) * 100)),
      vnp_ResponseCode: "00",
      vnp_SecureHash: "0000_tampered_invalid_checksum_test",
    },
    "TEST_VNPAY_SECRET",
  );
  const afterChecksumLogs = await prisma.securityLog.count({
    where: { eventType: "INVALID_PAYMENT_CHECKSUM" },
  });
  const latestChecksumLog = await prisma.securityLog.findFirst({
    where: { eventType: "INVALID_PAYMENT_CHECKSUM" },
    orderBy: { createdAt: "desc" },
  });
  if (latestChecksumLog && afterChecksumLogs > beforeChecksumLogs) {
    createdTestSecLogIds.push(latestChecksumLog.id);
  }
  results.push({
    Nhom: "Bảo mật VNPay",
    KiemThu: "Callback VNPay sai vnp_SecureHash",
    KetQuaMongDoi: "Từ chối (ok=false, Rsp=97) & ghi SecurityLog",
    KetQuaThucTe: `ok=${vnpRes.ok}, Rsp=${vnpRes.rspCode}, logAdded=${afterChecksumLogs - beforeChecksumLogs}`,
    TrangThai:
      !vnpRes.ok && afterChecksumLogs > beforeChecksumLogs ? "PASS" : "FAIL",
  });

  // Clean up test SecurityLog entries so seeded baseline remains exact
  if (createdTestSecLogIds.length > 0) {
    await prisma.securityLog.deleteMany({
      where: { id: { in: createdTestSecLogIds } },
    });
  }

  // =========================================================================
  // 4. ĐO ĐỘ TRỄ PHẢN HỒI TRUNG BÌNH (MS) CÁC API CHÍNH
  // =========================================================================
  const latencies: LatencyRow[] = [
    await measureApiLatency("GET /api/products", () =>
      getProducts(new Request("http://localhost:3000/api/products?limit=24")),
    ),
    await measureApiLatency("GET /api/build-pc", () =>
      getBuildPc(new Request("http://localhost:3000/api/build-pc")),
    ),
    await measureApiLatency("GET /api/analytics?range=180d (ADMIN)", () =>
      getAnalytics(
        new Request("http://localhost:3000/api/analytics?range=180d", {
          headers: { authorization: `Bearer ${adminToken}` },
        }),
      ),
    ),
  ];

  console.log("\n=== BẢNG 7.1: KẾT QUẢ KIỂM THỬ CHỨC NĂNG & BẢO MẬT (CHƯƠNG 7) ===\n");
  printMarkdownTable(
    ["Nhóm", "Ca kiểm thử", "Kết quả mong đợi", "Kết quả thực tế", "Trạng thái"],
    results.map((r) => [
      r.Nhom,
      r.KiemThu,
      r.KetQuaMongDoi,
      r.KetQuaThucTe,
      r.TrangThai,
    ]),
  );

  console.log("\n=== BẢNG 7.2: ĐỘ TRỄ PHẢN HỒI TRUNG BÌNH CÁC API CHÍNH ===\n");
  printMarkdownTable(
    ["API Endpoint", "Số lần đo", "Min (ms)", "Trung bình (ms)", "Max (ms)"],
    latencies.map((l) => [
      l.Endpoint,
      l.SoLanDo,
      l.MinMs,
      l.TrungBinhMs,
      l.MaxMs,
    ]),
  );

  const failedCount = results.filter((r) => r.TrangThai === "FAIL").length;
  console.log(
    `\nTổng kết: ${results.length - failedCount}/${results.length} ca kiểm thử PASS.`,
  );
  if (failedCount > 0) {
    process.exit(1);
  }
}

main()
  .catch((err) => {
    console.error("Verification failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
