import type { CategoryCode, Prisma } from "@/generated/prisma/client";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import prisma from "@/lib/prisma";

const VALID_CATEGORIES = new Set<string>([
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
]);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category")?.toUpperCase();
    const brand = searchParams.get("brand")?.trim();
    const socket = searchParams.get("socket")?.trim();
    const ramType = searchParams.get("ramType")?.trim();
    const q = searchParams.get("q")?.trim();
    const sort = searchParams.get("sort") || "popular";
    const minPriceRaw = searchParams.get("minPrice");
    const maxPriceRaw = searchParams.get("maxPrice");
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 64)));

    const where: Prisma.ProductWhereInput = { isActive: true };

    if (category && VALID_CATEGORIES.has(category)) {
      where.category = { code: category as CategoryCode };
    }
    if (brand && brand !== "ALL") {
      where.brand = { equals: brand, mode: "insensitive" };
    }
    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { brand: { contains: q, mode: "insensitive" } },
        { sku: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }

    const minPrice = minPriceRaw ? Number(minPriceRaw) : undefined;
    const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : undefined;
    if (
      (minPrice !== undefined && Number.isFinite(minPrice)) ||
      (maxPrice !== undefined && Number.isFinite(maxPrice))
    ) {
      where.salePrice = {
        ...(minPrice !== undefined && Number.isFinite(minPrice) ? { gte: minPrice } : {}),
        ...(maxPrice !== undefined && Number.isFinite(maxPrice) ? { lte: maxPrice } : {}),
      };
    }

    if (socket && socket !== "ALL") {
      where.spec = {
        ...(where.spec as Prisma.ProductSpecWhereInput),
        socket: { equals: socket, mode: "insensitive" },
      };
    }
    if (ramType && ramType !== "ALL") {
      where.spec = {
        ...(where.spec as Prisma.ProductSpecWhereInput),
        ramType: { equals: ramType, mode: "insensitive" },
      };
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput = { reviewCount: "desc" };
    if (sort === "price_asc") orderBy = { salePrice: "asc" };
    else if (sort === "price_desc") orderBy = { salePrice: "desc" };
    else if (sort === "rating") orderBy = { ratingAvg: "desc" };
    else if (sort === "newest") orderBy = { createdAt: "desc" };

    const items = await prisma.product.findMany({
      where,
      include: { category: true, spec: true },
      orderBy,
      take: limit,
    });

    const serialized = items.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      slug: p.slug,
      brand: p.brand,
      description: p.description,
      imageUrl: p.imageUrl,
      salePrice: Number(p.salePrice),
      stockQty: p.stockQty,
      ratingAvg: p.ratingAvg,
      reviewCount: p.reviewCount,
      categoryCode: p.category.code,
      categoryName: p.category.name,
      spec: p.spec,
    }));

    return apiSuccess({
      items: serialized,
      total: serialized.length,
    });
  } catch (error) {
    console.error("[GET /api/products]", error);
    return apiServerError();
  }
}
