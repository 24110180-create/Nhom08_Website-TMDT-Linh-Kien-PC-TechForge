import type { NextRequest } from "next/server";
import { z } from "zod";
import { CategoryCode, Prisma } from "@/generated/prisma/client";
import {
  apiConflict,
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
import { sanitizeNullableText, sanitizeText, slugify } from "@/lib/security";

const createProductSchema = z.object({
  sku: z.string().trim().min(2).max(64),
  name: z.string().trim().min(2).max(200),
  slug: z.string().trim().max(220).optional(),
  brand: z.string().trim().min(1).max(100),
  description: z.string().max(5000).optional(),
  imageUrl: z.string().trim().max(500).optional(),
  costPrice: z.number().nonnegative(),
  salePrice: z.number().positive(),
  stockQty: z.number().int().nonnegative().default(0),
  categoryCode: z.nativeEnum(CategoryCode),
  isActive: z.boolean().default(true),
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

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    const isStaffOrAdmin = user?.role === "STAFF" || user?.role === "ADMIN";

    const { searchParams } = new URL(request.url);
    const categoryParam = searchParams.get("category")?.trim().toUpperCase();
    const brand = searchParams.get("brand")?.trim();
    const search = searchParams.get("search")?.trim();
    const socket = searchParams.get("socket")?.trim();
    const ramType = searchParams.get("ramType")?.trim();
    const minPrice = Number(searchParams.get("minPrice") || 0);
    const maxPrice = Number(searchParams.get("maxPrice") || 0);
    const inStock = searchParams.get("inStock") === "true";
    const includeInactive =
      isStaffOrAdmin && searchParams.get("includeInactive") === "true";
    const sort = searchParams.get("sort") || "newest";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 24)));

    const where: Prisma.ProductWhereInput = {
      ...(includeInactive ? {} : { isActive: true }),
      ...(inStock ? { stockQty: { gt: 0 } } : {}),
    };

    if (
      categoryParam &&
      categoryParam !== "ALL" &&
      Object.values(CategoryCode).includes(categoryParam as CategoryCode)
    ) {
      where.category = { code: categoryParam as CategoryCode };
    }

    if (brand) {
      where.brand = { contains: brand };
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { sku: { contains: search } },
        { brand: { contains: search } },
      ];
    }

    if (minPrice > 0 || maxPrice > 0) {
      where.salePrice = {
        ...(minPrice > 0 ? { gte: minPrice } : {}),
        ...(maxPrice > 0 ? { lte: maxPrice } : {}),
      };
    }

    if (socket || ramType) {
      where.spec = {
        ...(socket ? { socket } : {}),
        ...(ramType ? { ramType } : {}),
      };
    }

    const orderBy: Prisma.ProductOrderByWithRelationInput =
      sort === "price_asc"
        ? { salePrice: "asc" }
        : sort === "price_desc"
          ? { salePrice: "desc" }
          : sort === "rating"
            ? { ratingAvg: "desc" }
            : { createdAt: "desc" };

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: productIncludeWithSpec,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return apiSuccess({
      items: products.map((p) => serializeProduct(p, isStaffOrAdmin)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch {
    return apiServerError("Không thể tải danh sách sản phẩm.");
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(request, ["STAFF", "ADMIN"], {
      path: "/api/products",
    });
    if (auth.response) return auth.response;

    const body = await request.json().catch(() => null);
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Dữ liệu sản phẩm không hợp lệ.", parsed.error.issues, 400);
    }

    const data = parsed.data;
    const category = await prisma.category.findUnique({
      where: { code: data.categoryCode },
    });
    if (!category) {
      return apiValidationError("Danh mục sản phẩm không tồn tại.", undefined, 400);
    }

    const generatedSlug = data.slug ? slugify(data.slug) : slugify(`${data.name}-${data.sku}`);

    const created = await prisma.product.create({
      data: {
        sku: sanitizeText(data.sku).toUpperCase(),
        name: sanitizeText(data.name),
        slug: generatedSlug,
        brand: sanitizeText(data.brand),
        description: sanitizeNullableText(data.description),
        imageUrl:
          sanitizeNullableText(data.imageUrl) ||
          `/images/products/${data.categoryCode.toLowerCase()}.jpg`,
        costPrice: data.costPrice,
        salePrice: data.salePrice,
        stockQty: data.stockQty,
        isActive: data.isActive,
        categoryId: category.id,
        ...(data.spec
          ? {
              spec: {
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
              },
            }
          : {}),
      },
      include: productIncludeWithSpec,
    });

    return apiSuccess({ item: serializeProduct(created, true) }, 201);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return apiConflict("SKU hoặc slug sản phẩm đã tồn tại.");
    }
    return apiServerError("Không thể tạo sản phẩm mới.");
  }
}
