
import { z } from "zod";

export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

export const PAYMENT_METHODS = [
  "VNPAY",
  "COD",
  "INSTALLMENT",
] as const;

export const PAYMENT_STATUSES = [
  "PENDING",
  "SUCCESS",
  "FAILED",
  "REFUNDED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_TRANSITIONS: Record<
  OrderStatus,
  readonly OrderStatus[]
> = {
  PENDING: ["CONFIRMED"],
  CONFIRMED: ["PROCESSING"],
  PROCESSING: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export function canTransitionOrderStatus(
  currentStatus: OrderStatus,
  nextStatus: OrderStatus,
): boolean {
  return ORDER_STATUS_TRANSITIONS[currentStatus].includes(
    nextStatus,
  );
}

export const orderListQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(100000)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(10),

  q: z.string()
    .trim()
    .max(191)
    .default(""),

  status: z
    .enum(["ALL", ...ORDER_STATUSES])
    .default("ALL"),

  paymentMethod: z
    .enum(["ALL", ...PAYMENT_METHODS])
    .default("ALL"),

  paymentStatus: z
    .enum(["ALL", ...PAYMENT_STATUSES])
    .default("ALL"),

  source: z
    .enum(["ALL", "BUILD_PC", "DIRECT"])
    .default("ALL"),

  sort: z
    .enum([
      "newest",
      "oldest",
      "amount_desc",
      "amount_asc",
    ])
    .default("newest"),
});

export const updateOrderStatusSchema = z
  .object({
    status: z.enum(ORDER_STATUSES),
  })
  .strict();

export type OrderListQuery = z.infer<
  typeof orderListQuerySchema
>;

export type UpdateOrderStatusInput = z.infer<
  typeof updateOrderStatusSchema
>;
