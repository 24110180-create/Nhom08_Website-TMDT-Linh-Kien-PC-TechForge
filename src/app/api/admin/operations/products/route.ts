import type { NextRequest } from "next/server";
import { z } from "zod";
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

const createProductSchema = z.object({
  categoryCode: z.enum([
    "CPU", "MAINBOARD", "RAM", "VGA", "SSD", "PSU", "CASE", "COOLER", "MONITOR", "KEYBOARD", "MOUSE",
  ]),
  sku: z.string().trim().min(3).max(60),
  name: z.string().trim().min(3).max(180),
  brand: z.string().trim().min(2).max(60),
  price: z.number().positive(),
  originalPrice: z.number().positive().optional(),
  stock: z.number().int().min(0),
  imageUrl: z.string().trim().min(1).max(500).optional(),
  description: z.string().trim().min(5).max(2000),
  specs: z.record(z.string(), z.unknown()),
});

const patchProductSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(3).max(180).optional(),
  brand: z.string().trim().min(2).max(60).optional(),
  price: z.number().positive().optional(),
  originalPrice: z.number().positive().optional(),
  stock: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
  specs: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(request: NextRequest) {
  const { user, response } = await requireRole(request, ["STAFF", "ADMIN"], "/api/admin/operations/products");
  if (response) return response;

  try {
    const q = request.nextUrl.searchParams.get("q")?.trim().toLowerCase() ?? "";
    const cat = request.nextUrl.searchParams.get("category")?.trim().toUpperCase() ?? "";

    const products = await prisma.product.findMany({
      where: cat && cat !== "ALL" ? { category: { code: cat as never } } : undefined,
      include: { category: { select: { code: true, name: true } } },
      orderBy: [{ stock: "asc" }, { createdAt: "desc" }],
    });

    const filtered = q
      ? products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q),
        )
      : products;

    return apiSuccess({
      role: user.role,
      products: filtered.map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        slug: p.slug,
        brand: p.brand,
        // Chỉ ADMIN mới thấy costPrice — ẩn hoàn toàn với STAFF
        ...(user.role === "ADMIN" ? { costPrice: Number(p.costPrice) } : {}),
        price: Number(p.price),
        originalPrice: Number(p.originalPrice),
        stock: p.stock,
        imageUrl: p.imageUrl,
        description: p.description,
        specs: p.specs,
        isActive: p.isActive,
        categoryCode: p.category.code,
        categoryName: p.category.name,
      })),
    });
  } catch {
    return apiServerError("Không thể tải danh sách sản phẩm vận hành.");
  }
}

export async function POST(request: NextRequest) {
  const { user, response } = await requireRole(request, ["STAFF", "ADMIN"], "/api/admin/operations/products");
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Thông tin linh kiện không hợp lệ.", parsed.error.issues, 400);
    }

    const category = await prisma.category.findUnique({ where: { code: parsed.data.categoryCode } });
    if (!category) return apiNotFound("Danh mục không tồn tại.");

    const cleanName = sanitizeText(parsed.data.name);
    const slug = `${slugify(cleanName)}-${parsed.data.sku.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
    const defaultImg = `/images/products/${parsed.data.categoryCode.toLowerCase()}.jpg`;

    const created = await prisma.product.create({
      data: {
        categoryId: category.id,
        sku: parsed.data.sku.toUpperCase(),
        name: cleanName,
        slug,
        brand: sanitizeText(parsed.data.brand),
        costPrice: Math.round(parsed.data.price * 0.82),
        price: parsed.data.price,
        originalPrice: parsed.data.originalPrice ?? Math.round(parsed.data.price * 1.1),
        stock: parsed.data.stock,
        imageUrl: parsed.data.imageUrl || defaultImg,
        description: sanitizeText(parsed.data.description),
        specs: parsed.data.specs as object,
        isActive: true,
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
  const { user, response } = await requireRole(request, ["STAFF", "ADMIN"], "/api/admin/operations/products");
  if (response) return response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = patchProductSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError("Dữ liệu cập nhật không hợp lệ.", parsed.error.issues, 400);
    }

    const existing = await prisma.product.findUnique({ where: { id: parsed.data.id } });
    if (!existing) return apiNotFound("Không tìm thấy sản phẩm.");

    const updated = await prisma.product.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.name ? { name: sanitizeText(parsed.data.name) } : {}),
        ...(parsed.data.brand ? { brand: sanitizeText(parsed.data.brand) } : {}),
        ...(parsed.data.price !== undefined ? { price: parsed.data.price } : {}),
        ...(parsed.data.originalPrice !== undefined ? { originalPrice: parsed.data.originalPrice } : {}),
        ...(parsed.data.stock !== undefined ? { stock: parsed.data.stock } : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
        ...(parsed.data.specs ? { specs: parsed.data.specs as object } : {}),
      },
    });

    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: parsed.data.price !== undefined ? "PRODUCT_PRICE_UPDATED" : "PRODUCT_STOCK_UPDATED",
      targetResource: `/api/admin/operations/products/${updated.id}`,
      request,
      status: "SUCCESS",
      details: `Cập nhật ${existing.sku}: giá ${Number(existing.price)}→${Number(updated.price)}, kho ${existing.stock}→${updated.stock}`,
    });

    return apiSuccess({ id: updated.id, price: Number(updated.price), stock: updated.stock });
  } catch {
    return apiServerError("Không thể cập nhật sản phẩm.");
  }
}
