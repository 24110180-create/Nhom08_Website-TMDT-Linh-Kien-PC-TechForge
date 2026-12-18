import crypto from "node:crypto";

export interface VnpayConfig {
  tmnCode: string;
  hashSecret: string;
  vnpUrl: string;
  returnUrl: string;
}

export interface BuildVnpayUrlInput {
  txnRef: string;
  amountVnd: number;
  orderInfo: string;
  ipAddress: string;
  locale?: "vn" | "en";
  bankCode?: string;
  createDate?: Date;
}

export function isVnpayConfigured(): boolean {
  const tmn = process.env.VNPAY_TMN_CODE || process.env.VNP_TMN_CODE || "";
  const secret =
    process.env.VNPAY_HASH_SECRET || process.env.VNP_HASH_SECRET || "";
  return (
    tmn.trim().length > 0 &&
    secret.trim().length > 0 &&
    !tmn.startsWith("YOUR_") &&
    !secret.startsWith("YOUR_")
  );
}

export function getVnpayConfig(overrideConfig?: Partial<VnpayConfig>): VnpayConfig {
  const tmnCode =
    overrideConfig?.tmnCode ??
    process.env.VNPAY_TMN_CODE ??
    process.env.VNP_TMN_CODE ??
    "";
  const hashSecret =
    overrideConfig?.hashSecret ??
    process.env.VNPAY_HASH_SECRET ??
    process.env.VNP_HASH_SECRET ??
    "";
  const vnpUrl =
    overrideConfig?.vnpUrl ??
    process.env.VNPAY_URL ??
    "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
  const returnUrl =
    overrideConfig?.returnUrl ??
    process.env.VNPAY_RETURN_URL ??
    `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/payment/vnpay-return`;

  if (!tmnCode || !hashSecret) {
    throw new Error(
      "VNPAY_TMN_CODE and VNPAY_HASH_SECRET must be configured in environment variables.",
    );
  }

  return { tmnCode, hashSecret, vnpUrl, returnUrl };
}

/**
 * Formats a Date into VNPay GMT+7 timestamp format: YYYYMMDDHHmmss.
 */
export function formatVnpayDate(date: Date): string {
  const gmt7Ms = date.getTime() + 7 * 60 * 60 * 1000;
  const gmt7 = new Date(gmt7Ms);
  const pad = (n: number) => String(n).padStart(2, "0");

  return [
    gmt7.getUTCFullYear(),
    pad(gmt7.getUTCMonth() + 1),
    pad(gmt7.getUTCDate()),
    pad(gmt7.getUTCHours()),
    pad(gmt7.getUTCMinutes()),
    pad(gmt7.getUTCSeconds()),
  ].join("");
}

function encodeVnpayValue(value: string): string {
  return encodeURIComponent(value).replace(/%20/g, "+");
}

export function sortVnpayParams(
  params: Record<string, string | number | undefined | null>,
): Record<string, string> {
  const sorted: Record<string, string> = {};
  const keys = Object.keys(params)
    .filter((key) => {
      const val = params[key];
      return val !== undefined && val !== null && String(val) !== "";
    })
    .sort();

  for (const key of keys) {
    sorted[key] = encodeVnpayValue(String(params[key]));
  }

  return sorted;
}

function buildSignData(sortedEncodedParams: Record<string, string>): string {
  return Object.entries(sortedEncodedParams)
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
}

export function signVnpayData(signData: string, hashSecret: string): string {
  return crypto
    .createHmac("sha512", hashSecret)
    .update(Buffer.from(signData, "utf-8"))
    .digest("hex");
}

export function buildVnpayPaymentUrl(
  input: BuildVnpayUrlInput,
  overrideConfig?: Partial<VnpayConfig>,
): string {
  const config = getVnpayConfig(overrideConfig);
  const now = input.createDate ?? new Date();
  const expireDate = new Date(now.getTime() + 15 * 60 * 1000);

  const rawParams: Record<string, string | number | undefined> = {
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: config.tmnCode,
    vnp_Locale: input.locale ?? "vn",
    vnp_CurrCode: "VND",
    vnp_TxnRef: input.txnRef,
    vnp_OrderInfo: input.orderInfo,
    vnp_OrderType: "other",
    vnp_Amount: Math.round(input.amountVnd * 100),
    vnp_ReturnUrl: config.returnUrl,
    vnp_IpAddr: input.ipAddress || "127.0.0.1",
    vnp_CreateDate: formatVnpayDate(now),
    vnp_ExpireDate: formatVnpayDate(expireDate),
    vnp_BankCode: input.bankCode,
  };

  const sortedParams = sortVnpayParams(rawParams);
  const signData = buildSignData(sortedParams);
  const secureHash = signVnpayData(signData, config.hashSecret);

  return `${config.vnpUrl}?${signData}&vnp_SecureHash=${secureHash}`;
}

export function verifyVnpaySignature(
  queryParams: Record<string, string | undefined>,
  hashSecretOverride?: string,
): { isValid: boolean; computedHash: string; receivedHash: string } {
  const receivedHash = (queryParams.vnp_SecureHash || "").toLowerCase();
  if (!receivedHash) {
    return { isValid: false, computedHash: "", receivedHash: "" };
  }

  const hashSecret = hashSecretOverride ?? getVnpayConfig().hashSecret;
  const filtered: Record<string, string> = {};

  for (const [key, value] of Object.entries(queryParams)) {
    if (
      key !== "vnp_SecureHash" &&
      key !== "vnp_SecureHashType" &&
      value !== undefined &&
      value !== ""
    ) {
      filtered[key] = value;
    }
  }

  const sortedParams = sortVnpayParams(filtered);
  const signData = buildSignData(sortedParams);
  const computedHash = signVnpayData(signData, hashSecret).toLowerCase();

  const a = Buffer.from(computedHash, "utf-8");
  const b = Buffer.from(receivedHash, "utf-8");
  const isValid = a.length === b.length && crypto.timingSafeEqual(a, b);

  return { isValid, computedHash, receivedHash };
}
