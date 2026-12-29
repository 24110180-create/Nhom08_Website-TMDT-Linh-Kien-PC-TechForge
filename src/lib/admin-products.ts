
import { z } from "zod";
import { sanitizeText } from "@/lib/security";

export const CATEGORY_CODES = [
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
] as const;

const cleanText = (max: number) =>
  z.string()
    .trim()
    .max(max)
    .transform((value) => sanitizeText(value, max))
    .pipe(z.string().min(1));

const optionalSpecText = cleanText(100).nullable().optional();

const optionalSpecInt = z.number()
  .int()
  .positive()
  .max(2147483647)
  .nullable()
  .optional();

export const productSpecSchema = z.object({
  socket: optionalSpecText,
  ramType: optionalSpecText,
  ramSlots: optionalSpecInt,
  maxRamGb: optionalSpecInt,
  ramCapacityGb: optionalSpecInt,
  tdpWatt: optionalSpecInt,
  psuWattage: optionalSpecInt,
  formFactor: optionalSpecText,
  vgaLengthMm: optionalSpecInt,
  caseMaxVgaMm: optionalSpecInt,
}).strict();

const moneySchema = z.number()
  .finite()
  .min(0)
  .max(999999999999.99)
  .refine(
    (value) => Math.abs(value - Math.round(value * 100) / 100) < 0.000001,
    "Giá tiền chỉ được có tối đa hai chữ số thập phân."
  );

export const createProductSchema = z.object({
  sku: cleanText(100),
  name: cleanText(191),
  slug: z.string()
    .trim()
    .min(1)
    .max(191)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug chỉ được chứa chữ thường, số và dấu gạch ngang."
    ),
  brand: cleanText(100),
  description: z.string()
    .max(5000)
    .transform((value) => sanitizeText(value, 5000))
    .nullable()
    .optional(),
  imageUrl: z.string()
    .trim()
    .max(500)
    .refine(
      (value) => {
        if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) {
          return true;
        }

        try {
          const url = new URL(value);
          return ["http:", "https:"].includes(url.protocol);
        } catch {
          return false;
        }
      },
      "Đường dẫn hình ảnh không hợp lệ."
    )
    .nullable()
    .optional(),
  costPrice: moneySchema,
  salePrice: moneySchema,
  stockQty: z.number()
    .int()
    .min(0)
    .max(2147483647),
  categoryCode: z.enum(CATEGORY_CODES),
  isActive: z.boolean().optional(),
  spec: productSpecSchema.optional(),
}).strict();

export const updateProductSchema = createProductSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Không có dữ liệu cần cập nhật."
  );

export const productListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  q: z.string().trim().max(191).default(""),
  category: z.enum(["ALL", ...CATEGORY_CODES]).default("ALL"),
  status: z.enum(["ALL", "ACTIVE", "INACTIVE"]).default("ALL"),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductListQuery = z.infer<typeof productListQuerySchema>;
