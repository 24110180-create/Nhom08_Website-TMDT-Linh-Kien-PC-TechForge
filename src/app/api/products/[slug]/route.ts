import type { NextRequest } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import {
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { getCurrentUser, requireRole } from "@/lib/auth";
import {
  productIncludeWithSpec,
  serializeProduct,
} from "@/lib/product-serializer";
import prisma from "@/lib/prisma";
import { sanitizeNullableText, sanitizeText } from "@/lib/security";

const updateProductSchema = z.object({
  name: z.string().trim().min(2).max(200).optional(),
  brand: z.string().trim().min(1).max(100).optional(),
  description: z.string().max(5000).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  costPrice: z.number().nonnegative().optional(),
  salePrice: z.number().positive().optional(),
  stockQty: z.number().int().nonnegative().optional(),
  isActive: z.boolean().optional(),
  spec: z
    .object({
      socket: z.string().max(50).optional().nullable(),
      ramType: z.string().max(30).optional().nullable(),
      ramSlots: z.number().int().positive().optional().nullable(),
      maxRamGb: z.number().int().positive().optional().nullable(),
      ramCapacityGb: z.number().int().positive().optional().nullable(),
      tdpWatt: z.number().int().nonnegative().optional().nullable(),
      psuWattage: z.number().int().positive().optional().nullable(),
      formFactor: z.string().max(30).optional().nullable(),
      vgaLengthMm: z.number().int().positive().optional().nullable(),
      caseMaxVgaMm: z.number().int().positive().optional().nullable(),
      specJson: z.record(z.string(), z.unknown()).optional().nullable(),
    })
    .optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const user = await getCurrentUser(request);
    const isStaffOrAdmin = user?.role === "STAFF" || user?.role === "ADMIN";

    const product = await prisma.product.findFirst({
      where: {
        OR: [{ slug }, { id: slug }],
        ...(isStaffOrAdmin ? {} : { isActive: true }),
      },
      include: productIncludeWithSpec,
    });

    if (!product) {
      return apiNotFound("Không tìm thấy sản phẩm.");
    }

    // Truy vấn gợi ý sản phẩm hay được mua kèm từ OrderItem
    const relatedOrderRows = await prisma.orderItem.findMany({
      where: { productId: product.id },
      select: { orderId: true },
      take: 40,
    });
    const orderIds = relatedOrderRows.map((r) => r.orderId);

    let frequentlyBoughtTogether: ReturnType<typeof serializeProduct>[] = [];
    if (orderIds.length > 0) {
      const grouped = await prisma.orderItem.groupBy({
        by: ["productId"],
        where: {
          orderId: { in: orderIds },
          productId: { not: product.id },
        },
        _count: { productId: true },
        orderBy: { _count: { productId: "desc" } },
        take: 4,
      });

      if (grouped.length > 0) {
        const companionIds = grouped.map((g) => g.productId);
        const companions = await prisma.product.findMany({
          where: { id: { in: companionIds }, isActive: true },
          include: productIncludeWithSpec,
        });
        frequentlyBoughtTogether = companions.map((c) => serializeProduct(c, false));
      }
    }

    return apiSuccess({
      item: serializeProduct(product, isStaffOrAdmin),
      frequentlyBoughtTogether,
    });
  } catch {
    return apiServerError("Không thể tải chi tiết sản phẩm.");
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const auth = await requireRole(request, ["STAFF", "ADMIN"], {
      path: "/api/products/[slug]",
    });
    if (auth.response) return auth.response;

    const { slug } = await params;
    const existing = await prisma.product.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
    });
    if (!existing) {
      return apiNotFound("Không tìm thấy sản phẩm cần cập nhật.");
    }

    const body = await request.json().catch(() => null);
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Dữ liệu cập nhật không hợp lệ.", parsed.error.issues, 400);
    }

    const data = parsed.data;
    const updated = await prisma.product.update({
      where: { id: existing.id },
      data: {
        ...(data.name !== undefined ? { name: sanitizeText(data.name) } : {}),
        ...(data.brand !== undefined ? { brand: sanitizeText(data.brand) } : {}),
        ...(data.description !== undefined
          ? { description: sanitizeNullableText(data.description) }
          : {}),
        ...(data.imageUrl !== undefined
          ? { imageUrl: sanitizeNullableText(data.imageUrl) }
          : {}),
        ...(data.costPrice !== undefined ? { costPrice: data.costPrice } : {}),
        ...(data.salePrice !== undefined ? { salePrice: data.salePrice } : {}),
        ...(data.stockQty !== undefined ? { stockQty: data.stockQty } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        ...(data.spec
          ? {
              spec: {
                upsert: {
                  create: {
                    socket: sanitizeNullableText(data.spec.socket),
                    ramType: sanitizeNullableText(data.spec.ramType),
                    ramSlots: data.spec.ramSlots ?? null,
                    maxRamGb: data.spec.maxRamGb ?? null,
                    ramCapacityGb: data.spec.ramCapacityGb ?? null,
                    tdpWatt: data.spec.tdpWatt ?? null,
                    psuWattage: data.spec.psuWattage ?? null,
                    formFactor: sanitizeNullableText(data.spec.formFactor),
                    vgaLengthMm: data.spec.vgaLengthMm ?? null,
                    caseMaxVgaMm: data.spec.caseMaxVgaMm ?? null,
                    specJson: (data.spec.specJson ?? undefined) as
                      | Prisma.InputJsonValue
                      | undefined,
                  },
                  update: {
                    ...(data.spec.socket !== undefined
                      ? { socket: sanitizeNullableText(data.spec.socket) }
                      : {}),
                    ...(data.spec.ramType !== undefined
                      ? { ramType: sanitizeNullableText(data.spec.ramType) }
                      : {}),
                    ...(data.spec.ramSlots !== undefined ? { ramSlots: data.spec.ramSlots } : {}),
                    ...(data.spec.maxRamGb !== undefined ? { maxRamGb: data.spec.maxRamGb } : {}),
                    ...(data.spec.ramCapacityGb !== undefined
                      ? { ramCapacityGb: data.spec.ramCapacityGb }
                      : {}),
                    ...(data.spec.tdpWatt !== undefined ? { tdpWatt: data.spec.tdpWatt } : {}),
                    ...(data.spec.psuWattage !== undefined
                      ? { psuWattage: data.spec.psuWattage }
                      : {}),
                    ...(data.spec.formFactor !== undefined
                      ? { formFactor: sanitizeNullableText(data.spec.formFactor) }
                      : {}),
                    ...(data.spec.vgaLengthMm !== undefined
                      ? { vgaLengthMm: data.spec.vgaLengthMm }
                      : {}),
                    ...(data.spec.caseMaxVgaMm !== undefined
                      ? { caseMaxVgaMm: data.spec.caseMaxVgaMm }
                      : {}),
                    ...(data.spec.specJson !== undefined
                      ? {
                          specJson: (data.spec.specJson ?? Prisma.JsonNull) as Prisma.InputJsonValue,
                        }
                      : {}),
                  },
                },
              },
            }
          : {}),
      },
      include: productIncludeWithSpec,
    });

    return apiSuccess({ item: serializeProduct(updated, true) });
  } catch {
    return apiServerError("Không thể cập nhật sản phẩm.");
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const auth = await requireRole(request, ["STAFF", "ADMIN"], {
      path: "/api/products/[slug]",
    });
    if (auth.response) return auth.response;

    const { slug } = await params;
    const existing = await prisma.product.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
    });
    if (!existing) {
      return apiNotFound("Không tìm thấy sản phẩm.");
    }

    // Soft-delete để bảo toàn lịch sử đơn hàng & báo giá cũ
    const archived = await prisma.product.update({
      where: { id: existing.id },
      data: { isActive: false },
      select: { id: true, sku: true, isActive: true },
    });

    return apiSuccess({ item: archived, archived: true });
  } catch {
    return apiServerError("Không thể xóa/ẩn sản phẩm.");
  }
}
