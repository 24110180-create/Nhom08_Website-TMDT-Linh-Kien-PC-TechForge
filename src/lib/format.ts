import crypto from "node:crypto";

export function formatVnd(amount: number | string): string {
  const numeric = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(numeric)) return "0 ₫";
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(numeric))} ₫`;
}

function randomCode(prefix: string, bytes = 4): string {
  const hex = crypto.randomBytes(bytes).toString("hex").toUpperCase();
  return `${prefix}-${hex}`;
}

export function generateShareCode(): string {
  return randomCode("TFB", 4);
}

export function generateVerifyCode(): string {
  return randomCode("TFQ", 5);
}

export function generateOrderCode(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `TFO-${datePart}-${suffix}`;
}

export function generateTxnRef(): string {
  return `${Date.now()}${crypto.randomInt(100, 999)}`;
}
