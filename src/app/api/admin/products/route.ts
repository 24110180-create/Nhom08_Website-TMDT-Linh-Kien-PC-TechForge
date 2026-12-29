import type { Prisma } from "@/generated/prisma/client";
import {
  apiServerError,
  apiSuccess,
  apiValidationError,
  apiConflict,
} from "@/lib/api-response";
import { requireRoleWithAudit } from "@/lib/auth";
import {
  productListQuerySchema,
  createProductSchema,
} from "@/lib/admin-products";
import { enforceCsrfOrigin } from "@/lib/security";
import prisma from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const auth = await requireRoleWithAudit(request, ["ADMIN", "STAFF"]);

    if (auth.errorResponse) {
      return auth.errorResponse;
    }

    const { searchParams } = new URL(request.url);

    const parsed = productListQuerySchema.safeParse(
      Object.fromEntries(searchParams.entries())
    );

    if (!parsed.success) {
      return apiValidationError(
        "Tham số tìm kiếm hoặc phân trang không hợp lệ.",
        parsed.error.issues
      );
    }

    const { page, limit, q, category, status } = parsed.data;

    const where: Prisma.ProductWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q } },
        { sku: { contains: q } },
        { brand: { contains: q } },
      ];
    }

    if (category !== "ALL") {
      where.category = { code: category };
    }

    if (status !== "ALL") {
      where.isActive = status === "ACTIVE";
    }

    const [total, products, categories] = await prisma.$transaction([
      prisma.product.count({ where }),

      prisma.product.findMany({
        where,
        include: {
          category: true,
          spec: true,
        },
        orderBy: [
          { createdAt: "desc" },
          { id: "asc" },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),

      prisma.category.findMany({
        select: {
          id: true,
          code: true,
          name: true,
        },
        orderBy: {
          sortOrder: "asc",
        },
      }),
    ]);

    const items = products.map((product) => ({
      ...product,
      salePrice: Number(product.salePrice),
      costPrice: Number(product.costPrice),
    }));

    return apiSuccess({
      items,
      categories,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("[GET /api/admin/products]", error);
    return apiServerError();
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireRoleWithAudit(request, ["ADMIN", "STAFF"]);

    if (auth.errorResponse) {
      return auth.errorResponse;
    }

    const csrfError = await enforceCsrfOrigin(request);

    if (csrfError) {
      return csrfError;
    }

    const body = await request.json().catch(() => null);
    const parsed = createProductSchema.safeParse(body);

    if (!parsed.success) {
      return apiValidationError(
        "Thông tin sản phẩm không hợp lệ.",
        parsed.error.issues
      );
    }

    const { categoryCode, spec, ...productData } = parsed.data;

    const category = await prisma.category.findUnique({
      where: { code: categoryCode },
      select: { id: true },
    });

    if (!category) {
      return apiValidationError("Danh mục sản phẩm không tồn tại.");
    }

    const existing = await prisma.product.findFirst({
      where: {
        OR: [
          { sku: productData.sku },
          { slug: productData.slug },
        ],
      },
      select: { id: true },
    });

    if (existing) {
      return apiConflict("SKU hoặc slug sản phẩm đã tồn tại.");
    }

    const product = await prisma.product.create({
      data: {
        ...productData,
        categoryId: category.id,
        ...(spec ? { spec: { create: spec } } : {}),
      },
      include: {
        category: true,
        spec: true,
      },
    });

    return apiSuccess(
      {
        product: {
          ...product,
          salePrice: Number(product.salePrice),
          costPrice: Number(product.costPrice),
        },
      },
      201
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return apiConflict("SKU hoặc slug sản phẩm đã tồn tại.");
    }

    console.error("[POST /api/admin/products]", error);
    return apiServerError();
  }
}

