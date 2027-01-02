import crypto from "node:crypto";

const DEV_VNP_HASH_SECRET = "TECHFORGEPCVNPAYSANDBOXSECRETKEY2026";
const DEV_VNP_TMN_CODE = "TFPC2026";
const DEFAULT_VNP_URL = "https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html";

function getVnpConfig() {
  const tmnCode = process.env.VNP_TMN_CODE?.trim() || DEV_VNP_TMN_CODE;
  const hashSecret = process.env.VNP_HASH_SECRET?.trim() || DEV_VNP_HASH_SECRET;
  const payUrl = process.env.VNP_URL?.trim() || DEFAULT_VNP_URL;
  return { tmnCode, hashSecret, payUrl };
}

function formatVnpDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

export function sortAndEncodeVnpParams(params: Record<string, string>): string {
  const keys = Object.keys(params).sort();
  return keys
    .map(
      (k) =>
        `${encodeURIComponent(k)}=${encodeURIComponent(params[k]).replace(/%20/g, "+")}`,
    )
    .join("&");
}

export function signVnpayData(signData: string): string {
  const { hashSecret } = getVnpConfig();
  return crypto.createHmac("sha512", hashSecret).update(Buffer.from(signData, "utf-8")).digest("hex");
}

export function createVnpayPaymentUrl(input: {
  txnRef: string;
  amountVnd: number;
  orderInfo: string;
  ipAddress: string;
  returnUrl: string;
}) {
  const { tmnCode, payUrl } = getVnpConfig();
  const params: Record<string, string> = {
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: tmnCode,
    vnp_Locale: "vn",
    vnp_CurrCode: "VND",
    vnp_TxnRef: input.txnRef,
    vnp_OrderInfo: input.orderInfo,
    vnp_OrderType: "other",
    vnp_Amount: String(Math.round(input.amountVnd) * 100),
    vnp_ReturnUrl: input.returnUrl,
    vnp_IpAddr:
      !input.ipAddress || input.ipAddress === "::1" || input.ipAddress.startsWith("::")
        ? "127.0.0.1"
        : input.ipAddress,
    vnp_CreateDate: formatVnpDate(new Date()),
  };

  const signData = sortAndEncodeVnpParams(params);
  const secureHash = signVnpayData(signData);
  const url = `${payUrl}?${signData}&vnp_SecureHash=${secureHash}`;
  const isDevSandbox =
    tmnCode === DEV_VNP_TMN_CODE || tmnCode.startsWith("DAN_MA_");
  return { url, secureHash, tmnCode, isDevSandbox };
}

export function verifyVnpaySignature(rawParams: Record<string, string>): {
  isValid: boolean;
  receivedHash: string;
  expectedHash: string;
} {
  const copy = { ...rawParams };
  const receivedHash = copy.vnp_SecureHash ?? "";
  delete copy.vnp_SecureHash;
  delete copy.vnp_SecureHashType;

  const signData = sortAndEncodeVnpParams(copy);
  const expectedHash = signVnpayData(signData);

  const isValid =
    receivedHash.length === expectedHash.length &&
    receivedHash.length > 0 &&
    crypto.timingSafeEqual(
      Buffer.from(receivedHash.toLowerCase()),
      Buffer.from(expectedHash.toLowerCase()),
    );

  return { isValid, receivedHash, expectedHash };
}
