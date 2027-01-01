import {
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
  apiConflict,
} from "@/lib/api-response";
import { requireRoleWithAudit } from "@/lib/auth";
import { updateProductSchema } from "@/lib/admin-products";
import { enforceCsrfOrigin } from "@/lib/security";
import prisma from "@/lib/prisma";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRoleWithAudit(request, ["ADMIN", "STAFF"]);

    if (auth.errorResponse) {
      return auth.errorResponse;
    }

    const { id } = await context.params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        spec: true,
      },
    });

    if (!product) {
      return apiNotFound("Không tìm thấy sản phẩm.");
    }

    return apiSuccess({
      product: {
        ...product,
        salePrice: Number(product.salePrice),
        costPrice: Number(product.costPrice),
      },
    });
  } catch (error) {
    console.error("[GET /api/admin/products/[id]]", error);
    return apiServerError();
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRoleWithAudit(request, ["ADMIN", "STAFF"]);

    if (auth.errorResponse) {
      return auth.errorResponse;
    }

    const csrfError = await enforceCsrfOrigin(request);

    if (csrfError) {
      return csrfError;
    }

    const { id } = await context.params;

    const body = await request.json().catch(() => null);
    const parsed = updateProductSchema.safeParse(body);

    if (!parsed.success) {
      return apiValidationError(
        "Thông tin cập nhật không hợp lệ.",
        parsed.error.issues
      );
    }

    const existing = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        categoryId: true,
      },
    });

    if (!existing) {
      return apiNotFound("Không tìm thấy sản phẩm.");
    }

    const { categoryCode, spec, ...productData } = parsed.data;

    let categoryId = existing.categoryId;

    if (categoryCode) {
      const category = await prisma.category.findUnique({
        where: { code: categoryCode },
        select: { id: true },
      });

      if (!category) {
        return apiValidationError("Danh mục không tồn tại.");
      }

      if (category.id !== existing.categoryId) {
        return apiValidationError(
          "Không được thay đổi danh mục của sản phẩm đã tạo."
        );
      }

      categoryId = category.id;
    }

    const product = await prisma.product.update({
      where: { id },
      data: {
        ...productData,
        categoryId,
        ...(spec
          ? {
              spec: {
                upsert: {
                  create: spec,
                  update: spec,
                },
              },
            }
          : {}),
      },
      include: {
        category: true,
        spec: true,
      },
    });

    return apiSuccess({
      product: {
        ...product,
        salePrice: Number(product.salePrice),
        costPrice: Number(product.costPrice),
      },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error
    ) {
      if (error.code === "P2002") {
        return apiConflict("SKU hoặc slug sản phẩm đã tồn tại.");
      }

      if (error.code === "P2025") {
        return apiNotFound("Không tìm thấy sản phẩm.");
      }
    }

    console.error("[PATCH /api/admin/products/[id]]", error);
    return apiServerError();
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRoleWithAudit(request, ["ADMIN", "STAFF"]);

    if (auth.errorResponse) {
      return auth.errorResponse;
    }

    const csrfError = await enforceCsrfOrigin(request);

    if (csrfError) {
      return csrfError;
    }

    const { id } = await context.params;

    const product = await prisma.product.update({
      where: { id },
      data: {
        isActive: false,
      },
      select: {
        id: true,
        sku: true,
        name: true,
        isActive: true,
      },
    });

    return apiSuccess({
      message: "Đã vô hiệu hóa sản phẩm.",
      product,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2025"
    ) {
      return apiNotFound("Không tìm thấy sản phẩm.");
    }

    console.error("[DELETE /api/admin/products/[id]]", error);
    return apiServerError();
  }
}
