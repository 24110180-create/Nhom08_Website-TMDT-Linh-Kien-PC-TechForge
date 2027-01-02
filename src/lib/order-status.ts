export type OrderStatusKey =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPING"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentStatusKey = "PENDING" | "PAID" | "FAILED";
export type PaymentMethodKey = "VNPAY" | "VIETQR" | "INSTALLMENT" | "COD";

export const ORDER_STATUS_META: Record<
  OrderStatusKey,
  { label: string; dot: string; badge: string; stepIndex: number }
> = {
  PENDING: {
    label: "Chờ duyệt",
    dot: "bg-amber-500",
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    stepIndex: 0,
  },
  CONFIRMED: {
    label: "Đã xác nhận",
    dot: "bg-blue-500",
    badge: "border-blue-200 bg-blue-50 text-blue-700",
    stepIndex: 1,
  },
  SHIPPING: {
    label: "Đang giao",
    dot: "bg-violet-500",
    badge: "border-violet-200 bg-violet-50 text-violet-700",
    stepIndex: 2,
  },
  COMPLETED: {
    label: "Hoàn thành",
    dot: "bg-emerald-500",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    stepIndex: 3,
  },
  CANCELLED: {
    label: "Đã hủy",
    dot: "bg-rose-500",
    badge: "border-rose-200 bg-rose-50 text-rose-700",
    stepIndex: -1,
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatusKey,
  { label: string; badge: string }
> = {
  PAID: {
    label: "Đã thanh toán",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  PENDING: {
    label: "Chờ thanh toán",
    badge: "border-amber-200 bg-amber-50 text-amber-800",
  },
  FAILED: {
    label: "Thất bại",
    badge: "border-rose-200 bg-rose-50 text-rose-700",
  },
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethodKey, string> = {
  VNPAY: "VNPay",
  VIETQR: "VietQR",
  INSTALLMENT: "Trả góp",
  COD: "COD",
};

/**
 * State Machine luồng chuyển trạng thái 1 chiều chuẩn cho STAFF.
 */
export const STAFF_ALLOWED_TRANSITIONS: Record<OrderStatusKey, OrderStatusKey[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPING", "CANCELLED"],
  SHIPPING: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export const ORDER_STEPS: Array<{ key: Exclude<OrderStatusKey, "CANCELLED">; label: string }> = [
  { key: "PENDING", label: "Chờ duyệt" },
  { key: "CONFIRMED", label: "Đã xác nhận" },
  { key: "SHIPPING", label: "Đang giao" },
  { key: "COMPLETED", label: "Hoàn thành" },
];

/**
 * Chống CSV Formula Injection (=, +, -, @, \t, \r) khi Admin xuất file CSV.
 */
export function csvEscape(value: unknown): string {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Ẩn/che thông tin nhạy cảm khi tra cứu đơn hàng công khai (/track-order).
 */
export function maskCustomerName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Khách hàng";
  if (parts.length === 1) {
    return `${parts[0].slice(0, 1)}***`;
  }
  return parts
    .map((part, idx) =>
      idx === parts.length - 1 ? part : `${part.slice(0, 1)}***`,
    )
    .join(" ");
}
