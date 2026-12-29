import type { NextRequest } from "next/server";
import { z } from "zod";
import type { CategoryCode, Prisma } from "@/generated/prisma/client";
import {
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { sanitizeText, slugify } from "@/lib/security";

const CATEGORY_CODES = [
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
  "MONITOR",
  "KEYBOARD",
  "MOUSE",
] as const;

const createProductSchema = z.object({
  categoryCode: z.enum(CATEGORY_CODES),
  sku: z.string().trim().min(3).max(60),
  name: z.string().trim().min(3).max(180),
  brand: z.string().trim().min(2).max(60),
  costPrice: z.number().positive().optional(),
  price: z.number().positive(),
  originalPrice: z.number().positive().optional(),
  stock: z.number().int().min(0),
  imageUrl: z.string().trim().min(1).max(500).optional(),
  description: z.string().trim().min(5).max(2000),
  specs: z.record(z.string(), z.unknown()),
  isActive: z.boolean().optional(),
});

const patchProductSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(3).max(180).optional(),
  brand: z.string().trim().min(2).max(60).optional(),
  costPrice: z.number().positive().optional(),
  price: z.number().positive().optional(),
  originalPrice: z.number().positive().optional(),
  stock: z.number().int().min(0).optional(),
  imageUrl: z.string().trim().min(1).max(500).optional(),
  description: z.string().trim().min(5).max(2000).optional(),
  isActive: z.boolean().optional(),
  specs: z.record(z.string(), z.unknown()).optional(),
  reason: z.string().trim().max(300).optional(),
});

const deleteSchema = z.object({
  id: z.string().min(1),
});

export async function GET(request: NextRequest) {
  const { user, response } = await requireRole(
    request,
    ["STAFF", "ADMIN"],
    "/api/admin/operations/products",
  );
  if (response) return response;

  try {
    const sp = request.nextUrl.searchParams;
    const q = sp.get("q")?.trim() ?? "";
    const cat = sp.get("category")?.trim().toUpperCase() ?? "";
    const brand = sp.get("brand")?.trim() ?? "";
    const stockStatus = sp.get("stockStatus")?.trim().toLowerCase() ?? "all";
    const sort = sp.get("sort")?.trim().toLowerCase() ?? "stock_asc";
    const fetchAll = sp.get("all") === "1";
    const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(sp.get("pageSize") ?? 12) || 12));

    const where: Prisma.ProductWhereInput = {};
    if (cat && cat !== "ALL" && CATEGORY_CODES.includes(cat as CategoryCode)) {
      where.category = { code: cat as CategoryCode };
    }
    if (brand && brand !== "ALL") {
      where.brand = brand;
    }
    if (q) {
      where.OR = [
        { name: { contains: q } },
        { sku: { contains: q } },
        { brand: { contains: q } },
      ];
    }
    if (stockStatus === "out") {
      where.stock = 0;
    } else if (stockStatus === "low") {
      where.stock = { gt: 0, lte: 10 };
    } else if (stockStatus === "in") {
      where.stock = { gt: 10 };
    } else if (stockStatus === "hidden") {
      where.isActive = false;
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput[];
    switch (sort) {
      case "price_asc":
        orderBy = [{ price: "asc" }];
        break;
      case "price_desc":
        orderBy = [{ price: "desc" }];
        break;
      case "newest":
        orderBy = [{ createdAt: "desc" }];
        break;
      case "stock_asc":
      default:
        orderBy = [{ stock: "asc" }, { createdAt: "desc" }];
        break;
    }

    const [total, products, brandRows] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: {
          category: { select: { code: true, name: true } },
          _count: { select: { orderItems: true, buildItems: true } },
        },
        orderBy,
        ...(fetchAll ? {} : { skip: (page - 1) * pageSize, take: pageSize }),
      }),
      prisma.product.findMany({
        distinct: ["brand"],
        select: { brand: true },
        orderBy: { brand: "asc" },
      }),
    ]);

    const isAdmin = user.role === "ADMIN";

    return apiSuccess({
      role: user.role,
      page: fetchAll ? 1 : page,
      pageSize: fetchAll ? total : pageSize,
      total,
      totalPages: fetchAll ? 1 : Math.max(1, Math.ceil(total / pageSize)),
      brands: brandRows.map((b) => b.brand),
      products: products.map((p) => {
        const priceNum = Number(p.price);
        const costNum = Number(p.costPrice);
        return {
          id: p.id,
          sku: p.sku,
          name: p.name,
          slug: p.slug,
          brand: p.brand,
          // TUYỆT ĐỐI strip costPrice và lãi gộp khi role là STAFF
          ...(isAdmin
            ? {
                costPrice: costNum,
                estimatedProfit: priceNum - costNum,
                orderItemsCount: p._count.orderItems,
                buildItemsCount: p._count.buildItems,
              }
            : {}),
          price: priceNum,
          originalPrice: Number(p.originalPrice),
          stock: p.stock,
          imageUrl: p.imageUrl,
          description: p.description,
          specs: p.specs,
          isActive: p.isActive,
          categoryCode: p.category.code,
          categoryName: p.category.name,
        };
      }),
    });
  } catch {
    return apiServerError("Không thể tải danh sách sản phẩm vận hành.");
  }
}

export async function POST(request: NextRequest) {
  const { user, response } = await requireRole(
    request,
    ["STAFF", "ADMIN"],
    "/api/admin/operations/products",
  );
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Thông tin linh kiện không hợp lệ.", parsed.error.issues, 400);
    }

    const category = await prisma.category.findUnique({
      where: { code: parsed.data.categoryCode },
    });
    if (!category) return apiNotFound("Danh mục không tồn tại.");

    const cleanName = sanitizeText(parsed.data.name);
    const skuUpper = parsed.data.sku.toUpperCase();
    const slug = `${slugify(cleanName)}-${skuUpper.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
    const safeImg =
      parsed.data.imageUrl &&
      (parsed.data.imageUrl.startsWith("/") || parsed.data.imageUrl.startsWith("https://"))
        ? parsed.data.imageUrl
        : parsed.data.categoryCode === "MOUSE"
          ? "/images/products/mouse-wireless.jpg"
          : `/images/products/${parsed.data.categoryCode.toLowerCase()}.jpg`;

    // STAFF không được đặt giá vốn tùy ý — server tự tính mặc định 82%
    const effectiveCostPrice =
      user.role === "ADMIN" && parsed.data.costPrice
        ? parsed.data.costPrice
        : Math.round(parsed.data.price * 0.82);

    const created = await prisma.product.create({
      data: {
        categoryId: category.id,
        sku: skuUpper,
        name: cleanName,
        slug,
        brand: sanitizeText(parsed.data.brand),
        costPrice: effectiveCostPrice,
        price: parsed.data.price,
        originalPrice: parsed.data.originalPrice ?? Math.round(parsed.data.price * 1.1),
        stock: parsed.data.stock,
        imageUrl: safeImg,
        description: sanitizeText(parsed.data.description),
        specs: parsed.data.specs as object,
        isActive: parsed.data.isActive ?? true,
      },
    });

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: "PRODUCT_CREATED",
      targetResource: `/api/admin/operations/products/${created.id}`,
      request,
      status: "SUCCESS",
      details: `Thêm sản phẩm mới ${created.sku} — ${created.name} (giá ${parsed.data.price}, kho ${parsed.data.stock})`,
    });

    return apiSuccess({ id: created.id, sku: created.sku, slug: created.slug }, 201);
  } catch {
    return apiServerError("Không thể tạo sản phẩm (có thể trùng mã SKU).");
  }
}

export async function PATCH(request: NextRequest) {
  const { user, response } = await requireRole(
    request,
    ["STAFF", "ADMIN"],
    "/api/admin/operations/products",
  );
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = patchProductSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Dữ liệu cập nhật không hợp lệ.", parsed.error.issues, 400);
    }

    const existing = await prisma.product.findUnique({ where: { id: parsed.data.id } });
    if (!existing) return apiNotFound("Không tìm thấy sản phẩm.");

    const safeImg =
      parsed.data.imageUrl &&
      (parsed.data.imageUrl.startsWith("/") || parsed.data.imageUrl.startsWith("https://"))
        ? parsed.data.imageUrl
        : undefined;

    const updated = await prisma.product.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.name ? { name: sanitizeText(parsed.data.name) } : {}),
        ...(parsed.data.brand ? { brand: sanitizeText(parsed.data.brand) } : {}),
        ...(user.role === "ADMIN" && parsed.data.costPrice !== undefined
          ? { costPrice: parsed.data.costPrice }
          : {}),
        ...(parsed.data.price !== undefined ? { price: parsed.data.price } : {}),
        ...(parsed.data.originalPrice !== undefined
          ? { originalPrice: parsed.data.originalPrice }
          : {}),
        ...(parsed.data.stock !== undefined ? { stock: parsed.data.stock } : {}),
        ...(safeImg ? { imageUrl: safeImg } : {}),
        ...(parsed.data.description
          ? { description: sanitizeText(parsed.data.description) }
          : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
        ...(parsed.data.specs ? { specs: parsed.data.specs as object } : {}),
      },
    });

    const reasonText = parsed.data.reason ? ` · Lý do: ${sanitizeText(parsed.data.reason)}` : "";
    let action = "PRODUCT_STOCK_UPDATED";
    if (parsed.data.price !== undefined || (user.role === "ADMIN" && parsed.data.costPrice !== undefined)) {
      action = "PRODUCT_PRICE_UPDATED";
    } else if (parsed.data.isActive !== undefined && parsed.data.stock === undefined && !parsed.data.specs) {
      action = "PRODUCT_VISIBILITY_UPDATED";
    } else if (parsed.data.specs) {
      action = "PRODUCT_SPECS_UPDATED";
    }

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action,
      targetResource: `/api/admin/operations/products/${updated.id}`,
      request,
      status: "SUCCESS",
      details: `Cập nhật ${existing.sku}: giá ${Number(existing.price)}→${Number(updated.price)}, kho ${existing.stock}→${updated.stock}, hiển thị ${existing.isActive}→${updated.isActive}${reasonText}`,
    });

    return apiSuccess({
      id: updated.id,
      sku: updated.sku,
      price: Number(updated.price),
      stock: updated.stock,
      isActive: updated.isActive,
      ...(user.role === "ADMIN" ? { costPrice: Number(updated.costPrice) } : {}),
    });
  } catch {
    return apiServerError("Không thể cập nhật sản phẩm.");
  }
}

export async function DELETE(request: NextRequest) {
  // CHỈ ADMIN mới được xóa sản phẩm — chặn STAFF 403 Forbidden
  const { user, response } = await requireRole(
    request,
    ["ADMIN"],
    "/api/admin/operations/products",
  );
  if (response) return response;

  try {
    const queryId = request.nextUrl.searchParams.get("id");
    const body = queryId ? { id: queryId } : await request.json().catch(() => null);
    const parsed = deleteSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Thiếu mã ID sản phẩm cần xóa.", parsed.error.issues, 400);
    }

    const existing = await prisma.product.findUnique({
      where: { id: parsed.data.id },
      include: {
        _count: {
          select: {
            orderItems: true,
            buildItems: true,
            cartItems: true,
            flashSaleItems: true,
          },
        },
      },
    });
    if (!existing) return apiNotFound("Không tìm thấy sản phẩm.");

    const hasReferences =
      existing._count.orderItems > 0 ||
      existing._count.buildItems > 0 ||
      existing._count.cartItems > 0 ||
      existing._count.flashSaleItems > 0;

    if (hasReferences) {
      await prisma.product.update({
        where: { id: existing.id },
        data: { isActive: false },
      });

      await recordAuditLog({
        userId: user.id,
        role: user.role,
        action: "PRODUCT_SOFT_DELETED",
        targetResource: `/api/admin/operations/products/${existing.id}`,
        request,
        status: "WARNING",
        details: `Ẩn an toàn (soft-delete) ${existing.sku} do đang có ${existing._count.orderItems} dòng đơn hàng / ${existing._count.buildItems} cấu hình PC tham chiếu.`,
      });

      return apiSuccess({
        id: existing.id,
        sku: existing.sku,
        mode: "SOFT_DELETED" as const,
        message: `Sản phẩm ${existing.sku} đã có đơn hàng/cấu hình tham chiếu nên được chuyển sang Tạm ẩn an toàn thay vì xóa vĩnh viễn.`,
      });
    }

    await prisma.product.delete({ where: { id: existing.id } });

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: "PRODUCT_HARD_DELETED",
      targetResource: `/api/admin/operations/products/${existing.id}`,
      request,
      status: "SUCCESS",
      details: `Xóa vĩnh viễn sản phẩm chưa phát sinh giao dịch: ${existing.sku} — ${existing.name}`,
    });

    return apiSuccess({
      id: existing.id,
      sku: existing.sku,
      mode: "HARD_DELETED" as const,
      message: `Đã xóa vĩnh viễn sản phẩm ${existing.sku}.`,
    });
  } catch {
    return apiServerError("Không thể xóa sản phẩm lúc này.");
  }
}
