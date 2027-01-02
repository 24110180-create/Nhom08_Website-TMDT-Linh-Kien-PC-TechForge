import crypto from "node:crypto";

export const WAREHOUSE_HCMC = {
  name: "Kho trung tâm TechForge PC — TP. Thủ Đức, TP.HCM",
  lat: 10.8506,
  lng: 106.7719,
};

export function sanitizeText(value: string): string {
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim();
}

export function sanitizeNullableText(value?: string | null): string | null {
  if (!value) return null;
  const cleaned = sanitizeText(value);
  return cleaned.length > 0 ? cleaned : null;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

export function verifySameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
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

export function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(amount))} ₫`;
}

export function generateOrderCode(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `TFO-${y}${m}${d}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

export function generateShareCode(): string {
  return `TFB-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export function generateDocCode(prefix: "QT" | "INV" | "RMA"): string {
  const y = new Date().getFullYear();
  return `${prefix}-${y}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

export function generateTxnRef(): string {
  return `VNP${Date.now().toString().slice(-8)}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

/**
 * Khoảng cách đường chim bay (km) từ kho TP.HCM tới tọa độ giao hàng (Haversine).
 */
export function calculateHaversineKm(
  lat: number,
  lng: number,
  originLat = WAREHOUSE_HCMC.lat,
  originLng = WAREHOUSE_HCMC.lng,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat - originLat);
  const dLng = toRad(lng - originLng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(originLat)) * Math.cos(toRad(lat)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function calculateShippingFee(distanceKm: number, subtotalVnd: number): number {
  if (subtotalVnd >= 30_000_000) return 0;
  if (distanceKm <= 8) return 30_000;
  if (distanceKm <= 30) return 50_000;
  if (distanceKm <= 150) return 85_000;
  return Math.min(250_000, 120_000 + Math.round((distanceKm - 150) * 80));
}

export function estimateDeliveryEta(distanceKm: number): string {
  if (distanceKm <= 15) return "Giao nhanh trong 2–4 giờ (nội thành TP.HCM)";
  if (distanceKm <= 120) return "Dự kiến 1 ngày làm việc";
  if (distanceKm <= 600) return "Dự kiến 2–3 ngày làm việc";
  return "Dự kiến 3–5 ngày làm việc";
}

export function calculateInstallmentPlan(
  totalAmountVnd: number,
  months: 3 | 6 | 9 | 12,
) {
  const rateByMonth: Record<3 | 6 | 9 | 12, number> = {
    3: 0,
    6: 0,
    9: 0.06,
    12: 0.09,
  };
  const annualRate = rateByMonth[months];
  const totalWithInterest = Math.round(
    totalAmountVnd * (1 + (annualRate * months) / 12),
  );
  return {
    months,
    annualRatePct: Math.round(annualRate * 100),
    totalWithInterest,
    monthlyPayment: Math.ceil(totalWithInterest / months),
  };
}
