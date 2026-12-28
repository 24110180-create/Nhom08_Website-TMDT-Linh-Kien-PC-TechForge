import crypto from "node:crypto";

export interface VnpayCreateParams {
  txnRef: string;
  amountVnd: number;
  orderInfo: string;
  ipAddr: string;
  returnUrl?: string;
  simulateBadChecksum?: boolean;
}

export interface VnpayVerifyResult {
  isValid: boolean;
  isSuccess: boolean;
  txnRef: string;
  amountVnd: number;
  transactionNo: string | null;
  bankCode: string | null;
  responseCode: string | null;
  rawParams: Record<string, string>;
}

const DEFAULT_DEV_VNPAY_SECRET = "TECHFORGE_PC_DEV_VNPAY_HASH_SECRET_2026";

function getVnpayConfig() {
  const tmnCode = process.env.VNPAY_TMN_CODE?.trim() || "";
  const hashSecret = process.env.VNPAY_HASH_SECRET?.trim() || "";
  const vnpUrl =
    process.env.VNPAY_URL?.trim() || "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/+$/,
    "",
  );
  const returnUrl =
    process.env.VNPAY_RETURN_URL?.trim() || `${appUrl}/api/payment/vnpay-return`;

  const isSandboxConfigured =
    tmnCode.length > 0 &&
    hashSecret.length > 0 &&
    tmnCode !== "YOUR_VNPAY_TMN_CODE" &&
    hashSecret !== "YOUR_VNPAY_HASH_SECRET";

  return {
    tmnCode: isSandboxConfigured ? tmnCode : "DEMO_TF08",
    hashSecret: isSandboxConfigured ? hashSecret : DEFAULT_DEV_VNPAY_SECRET,
    vnpUrl,
    returnUrl,
    isSandboxConfigured,
  };
}

function formatVnpDateGmt7(date = new Date()): string {
  const gmt7 = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const y = gmt7.getUTCFullYear();
  const m = String(gmt7.getUTCMonth() + 1).padStart(2, "0");
  const d = String(gmt7.getUTCDate()).padStart(2, "0");
  const hh = String(gmt7.getUTCHours()).padStart(2, "0");
  const mm = String(gmt7.getUTCMinutes()).padStart(2, "0");
  const ss = String(gmt7.getUTCSeconds()).padStart(2, "0");
  return `${y}${m}${d}${hh}${mm}${ss}`;
}

function encodeVnpValue(val: string): string {
  return encodeURIComponent(val).replace(/%20/g, "+");
}

function buildSortedSignData(params: Record<string, string>): string {
  return Object.keys(params)
    .sort()
    .map((key) => `${encodeVnpValue(key)}=${encodeVnpValue(params[key])}`)
    .join("&");
}

function signHmacSha512(secret: string, data: string): string {
  return crypto.createHmac("sha512", secret).update(Buffer.from(data, "utf-8")).digest("hex");
}

/**
 * Tạo URL thanh toán VNPay (Sandbox thật nếu đã cấu hình key, hoặc Demo Checkout ký HMAC-SHA512 cục bộ).
 */
export function buildVnpayPaymentUrl(input: VnpayCreateParams) {
  const cfg = getVnpayConfig();
  const cleanIp = input.ipAddr === "::1" ? "127.0.0.1" : input.ipAddr;
  const createDate = formatVnpDateGmt7();
  const amount = Math.round(input.amountVnd * 100);

  const vnpParams: Record<string, string> = {
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: cfg.tmnCode,
    vnp_Locale: "vn",
    vnp_CurrCode: "VND",
    vnp_TxnRef: input.txnRef,
    vnp_OrderInfo: input.orderInfo,
    vnp_OrderType: "other",
    vnp_Amount: String(amount),
    vnp_ReturnUrl: input.returnUrl || cfg.returnUrl,
    vnp_IpAddr: cleanIp,
    vnp_CreateDate: createDate,
  };

  if (cfg.isSandboxConfigured) {
    const signData = buildSortedSignData(vnpParams);
    const secureHash = signHmacSha512(cfg.hashSecret, signData);
    return {
      mode: "sandbox" as const,
      paymentUrl: `${cfg.vnpUrl}?${signData}&vnp_SecureHash=${secureHash}`,
      txnRef: input.txnRef,
    };
  }

  // Chế độ Demo cục bộ: tạo callback URL tới /api/payment/vnpay-return có chữ ký HMAC-SHA512 thật
  const demoCallbackParams: Record<string, string> = {
    vnp_TmnCode: cfg.tmnCode,
    vnp_Amount: String(amount),
    vnp_BankCode: "NCB",
    vnp_OrderInfo: input.orderInfo,
    vnp_PayDate: createDate,
    vnp_ResponseCode: "00",
    vnp_TransactionNo: `DEMO${Date.now().toString().slice(-8)}`,
    vnp_TransactionStatus: "00",
    vnp_TxnRef: input.txnRef,
  };

  const signData = buildSortedSignData(demoCallbackParams);
  const secureHash = input.simulateBadChecksum
    ? "0000000000000000_INVALID_CHECKSUM_TEST"
    : signHmacSha512(cfg.hashSecret, signData);
  const baseReturnUrl = input.returnUrl || cfg.returnUrl;

  return {
    mode: "demo" as const,
    paymentUrl: `${baseReturnUrl}?${signData}&vnp_SecureHash=${secureHash}`,
    txnRef: input.txnRef,
  };
}

/**
 * Xác thực chữ ký HMAC-SHA512 của VNPay Return / IPN.
 */
export function verifyVnpayCallback(searchParams: URLSearchParams): VnpayVerifyResult {
  const cfg = getVnpayConfig();
  const rawParams: Record<string, string> = {};
  const signParams: Record<string, string> = {};

  searchParams.forEach((value, key) => {
    rawParams[key] = value;
    if (key.startsWith("vnp_") && key !== "vnp_SecureHash" && key !== "vnp_SecureHashType") {
      signParams[key] = value;
    }
  });

  const receivedHash = (rawParams.vnp_SecureHash || "").trim().toLowerCase();
  const signData = buildSortedSignData(signParams);
  const expectedHash = signHmacSha512(cfg.hashSecret, signData).toLowerCase();

  const isValid =
    receivedHash.length > 0 &&
    expectedHash.length === receivedHash.length &&
    crypto.timingSafeEqual(Buffer.from(receivedHash), Buffer.from(expectedHash));

  const responseCode = rawParams.vnp_ResponseCode || null;
  const txnStatus = rawParams.vnp_TransactionStatus || responseCode;
  const isSuccess = isValid && responseCode === "00" && txnStatus === "00";

  return {
    isValid,
    isSuccess,
    txnRef: rawParams.vnp_TxnRef || "",
    amountVnd: Math.round(Number(rawParams.vnp_Amount || 0) / 100),
    transactionNo: rawParams.vnp_TransactionNo || null,
    bankCode: rawParams.vnp_BankCode || null,
    responseCode,
    rawParams,
  };
}
