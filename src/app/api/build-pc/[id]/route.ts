import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiForbidden,
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiUnauthorized,
  apiValidationError,
} from "@/lib/api-response";
import { getSessionUser } from "@/lib/auth";
import { evaluatePcBuild, type ProductSpecsJson } from "@/lib/compatibility";
import prisma from "@/lib/prisma";
import { sanitizeText, verifySameOrigin } from "@/lib/security";

const updateBuildSchema = z.object({
  name: z.string().trim().min(2, "Tên cấu hình tối thiểu 2 ký tự.").max(120).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(4).default(1),
      }),
    )
    .min(1, "Cấu hình cần ít nhất 1 linh kiện."),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    if (!verifySameOrigin(request)) {
      return apiForbidden("Origin không hợp lệ.");
    }
    const user = await getSessionUser(request);
    if (!user) return apiUnauthorized("Vui lòng đăng nhập để sửa cấu hình.");

    const { id } = await context.params;
    const existing = await prisma.pcBuild.findUnique({
      where: { id },
      select: { id: true, userId: true, name: true },
    });
    if (!existing) {
      return apiNotFound("Không tìm thấy cấu hình PC đã lưu.");
    }
    if (existing.userId !== user.id && user.role !== "ADMIN") {
      return apiForbidden("Bạn không có quyền chỉnh sửa cấu hình này.");
    }

    const body = await request.json().catch(() => null);
    const parsed = updateBuildSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(
        parsed.error.issues[0]?.message ?? "Dữ liệu cấu hình không hợp lệ.",
        parsed.error.issues,
        400,
      );
    }

    // Deduplicate productIds (keep latest quantity capped at 4)
    const itemMap = new Map<string, number>();
    for (const it of parsed.data.items) {
      itemMap.set(it.productId, Math.max(1, Math.min(4, it.quantity)));
    }
    const productIds = Array.from(itemMap.keys());

    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      include: { category: true },
    });

    if (products.length === 0) {
      return apiValidationError("Không tìm thấy linh kiện hợp lệ.", undefined, 400);
    }

    const resolvedItems = products.map((p) => ({
      product: p,
      quantity: itemMap.get(p.id) ?? 1,
    }));

    const evaluation = evaluatePcBuild(
      resolvedItems.map((r) => ({
        slotCode: r.product.category.code,
        name: r.product.name,
        price: Number(r.product.price),
        quantity: r.quantity,
        specs: (r.product.specs ?? {}) as ProductSpecsJson,
      })),
    );

    const nextName = parsed.data.name ? sanitizeText(parsed.data.name) : existing.name;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.pcBuildItem.deleteMany({ where: { pcBuildId: existing.id } });
      return tx.pcBuild.update({
        where: { id: existing.id },
        data: {
          name: nextName,
          segment: evaluation.segment,
          totalPrice: evaluation.totalPrice,
          totalTdp: evaluation.estimatedTdp,
          isCompatible: evaluation.isCompatible,
          items: {
            create: resolvedItems.map((r) => ({
              productId: r.product.id,
              slotCode: r.product.category.code,
              quantity: r.quantity,
            })),
          },
        },
        include: { items: true },
      });
    });

    return apiSuccess({
      id: updated.id,
      name: updated.name,
      segment: updated.segment,
      totalPrice: Number(updated.totalPrice),
      totalTdp: updated.totalTdp,
      isCompatible: updated.isCompatible,
      itemCount: updated.items.length,
    });
  } catch {
    return apiServerError("Không thể cập nhật cấu hình PC.");
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    if (!verifySameOrigin(request)) {
      return apiForbidden("Origin không hợp lệ.");
    }
    const user = await getSessionUser(request);
    if (!user) return apiUnauthorized("Vui lòng đăng nhập để xóa cấu hình.");

    const { id } = await context.params;
    const existing = await prisma.pcBuild.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });
    if (!existing) {
      return apiNotFound("Không tìm thấy cấu hình PC.");
    }
    if (existing.userId !== user.id && user.role !== "ADMIN") {
      return apiForbidden("Bạn không có quyền xóa cấu hình này.");
    }

    await prisma.pcBuild.delete({ where: { id: existing.id } });
    return apiSuccess({ deleted: true, id: existing.id });
  } catch {
    return apiServerError("Không thể xóa cấu hình PC.");
  }
}
