import crypto from "node:crypto";

const WAREHOUSE_COORDS = {
  lat: 10.8506,
  lng: 106.7719, // Kho TechForge PC — TP. Thủ Đức, TP.HCM
};

/**
 * Làm sạch chuỗi đầu vào người dùng để chống XSS cơ bản.
 */
export function sanitizeText(value: string): string {
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim();
}

export function sanitizeNullableText(value?: string | null): string | null {
  if (!value) return null;
  const cleaned = sanitizeText(value);
  return cleaned.length > 0 ? cleaned : null;
}

/**
 * Lấy địa chỉ IP client chuẩn hóa từ header proxy.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "127.0.0.1";
}

/**
 * Kiểm tra Same-Origin cơ bản (hỗ trợ chống CSRF khi trình duyệt gửi Origin).
 */
export function verifySameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Cho phép API client / curl / server-to-server khi không gửi Origin

  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  try {
    const originHost = new URL(origin).host;
    if (host && originHost === host) return true;
    if (appUrl && originHost === new URL(appUrl).host) return true;
  } catch {
    return false;
  }
  return false;
}

export function generateOrderCode(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `TFO-${y}${m}${d}-${rand}`;
}

export function generateShareCode(): string {
  const token = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `TFB-${token}`;
}

export function generateVerifyCode(): string {
  const token = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `TFQ-${token}`;
}

export function generateVnpayTxnRef(): string {
  const ts = Date.now().toString().slice(-8);
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `TF${ts}${rand}`;
}

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Tính khoảng cách đường chim bay (km) bằng công thức Haversine.
 */
export function calculateHaversineKm(
  lat: number,
  lng: number,
  originLat = WAREHOUSE_COORDS.lat,
  originLng = WAREHOUSE_COORDS.lng,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat - originLat);
  const dLng = toRad(lng - originLng);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(originLat)) * Math.cos(toRad(lat)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadiusKm * c * 10) / 10;
}

/**
 * Quy đổi phí vận chuyển dựa trên khoảng cách (km) và tổng tiền hàng (VND).
 */
export function calculateShippingFee(distanceKm: number, subtotalVnd: number): number {
  if (subtotalVnd >= 30_000_000) return 0;
  if (distanceKm <= 5) return 30_000;
  const extraKm = Math.ceil(distanceKm - 5);
  return Math.min(350_000, 30_000 + extraKm * 5_000);
}

/**
 * Tính kế hoạch trả góp mô phỏng 3 / 6 / 9 / 12 tháng.
 */
export function calculateInstallmentPlan(totalAmountVnd: number, months: 3 | 6 | 9 | 12) {
  const annualRateMap: Record<3 | 6 | 9 | 12, number> = {
    3: 0,
    6: 0,
    9: 0.06,
    12: 0.09,
  };
  const rate = annualRateMap[months];
  const totalWithInterest = Math.round(totalAmountVnd * (1 + (rate * months) / 12));
  const monthlyAmount = Math.ceil(totalWithInterest / months);
  return {
    months,
    interestRatePct: Math.round(rate * 100),
    totalWithInterest,
    monthlyAmount,
  };
}
