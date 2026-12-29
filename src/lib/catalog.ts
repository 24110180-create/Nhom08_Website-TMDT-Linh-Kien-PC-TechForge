import type { CategoryCode, CategoryGroupType, Prisma } from "@/generated/prisma/client";
import type { ProductSpecsJson } from "@/lib/compatibility";
import prisma from "@/lib/prisma";

export interface PublicProductDTO {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  price: number;
  originalPrice: number;
  stock: number;
  imageUrl: string;
  description: string;
  specs: ProductSpecsJson;
  ratingAvg: number;
  reviewCount: number;
  isActive: boolean;
  category: {
    id: string;
    name: string;
    slug: string;
    code: CategoryCode;
    groupType: CategoryGroupType;
  };
  flashSale?: {
    salePrice: number;
    stockLimit: number;
    soldCount: number;
    endAt: string;
  } | null;
}

export interface CategoryWithCountDTO {
  id: string;
  name: string;
  slug: string;
  code: CategoryCode;
  groupType: CategoryGroupType;
  displayOrder: number;
  productCount: number;
}

export interface ProductQueryFilters {
  category?: string;
  q?: string;
  brand?: string;
  socket?: string;
  ramType?: string;
  capacity?: string;
  wattage?: string;
  formFactor?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface ProductFacetsDTO {
  brands: string[];
  sockets: string[];
  ramTypes: string[];
  capacities: string[];
  wattages: number[];
  formFactors: string[];
  priceRange: { min: number; max: number };
}

export interface FlashSaleActiveDTO {
  id: string;
  name: string;
  startAt: string;
  endAt: string;
  items: Array<{
    id: string;
    salePrice: number;
    stockLimit: number;
    soldCount: number;
    product: PublicProductDTO;
  }>;
}

function serializeProduct(
  p: Prisma.ProductGetPayload<{
    include: {
      category: true;
      flashSaleItems: {
        include: { flashSale: true };
      };
    };
  }>,
  now = new Date(),
): PublicProductDTO {
  const activeFs = p.flashSaleItems?.find(
    (item) =>
      item.flashSale.isActive &&
      item.flashSale.startAt <= now &&
      item.flashSale.endAt >= now &&
      item.soldCount < item.stockLimit,
  );

  return {
    id: p.id,
    sku: p.sku,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
    price: Number(p.price),
    originalPrice: Number(p.originalPrice),
    stock: p.stock,
    imageUrl: p.imageUrl,
    description: p.description,
    specs: (p.specs ?? {}) as ProductSpecsJson,
    ratingAvg: Number(p.ratingAvg),
    reviewCount: p.reviewCount,
    isActive: p.isActive,
    category: {
      id: p.category.id,
      name: p.category.name,
      slug: p.category.slug,
      code: p.category.code,
      groupType: p.category.groupType,
    },
    flashSale: activeFs
      ? {
          salePrice: Number(activeFs.salePrice),
          stockLimit: activeFs.stockLimit,
          soldCount: activeFs.soldCount,
          endAt: activeFs.flashSale.endAt.toISOString(),
        }
      : null,
  };
}

export async function getCategoriesWithCounts(): Promise<CategoryWithCountDTO[]> {
  const categories = await prisma.category.findMany({
    orderBy: { displayOrder: "asc" },
    include: {
      _count: {
        select: { products: { where: { isActive: true } } },
      },
    },
  });

  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    code: c.code,
    groupType: c.groupType,
    displayOrder: c.displayOrder,
    productCount: c._count.products,
  }));
}

function normalizeFilter(val?: string | null): string {
  return (val ?? "").trim().toUpperCase();
}

export async function queryProducts(filters: ProductQueryFilters = {}) {
  const now = new Date();
  const categoryFilter = filters.category?.trim();
  const categoryUpper = categoryFilter?.toUpperCase() ?? "";

  const where: Prisma.ProductWhereInput = { isActive: true };
  if (categoryFilter && categoryUpper !== "ALL") {
    const validCodes: CategoryCode[] = [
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
    ];
    if (validCodes.includes(categoryUpper as CategoryCode)) {
      where.category = { code: categoryUpper as CategoryCode };
    } else {
      where.category = { slug: categoryFilter.toLowerCase() };
    }
  }

  const rawRows = await prisma.product.findMany({
    where,
    include: {
      category: true,
      flashSaleItems: {
        include: { flashSale: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const baseProducts = rawRows.map((row) => serializeProduct(row, now));

  // Tính toán facets dựa trên danh mục đang chọn (trước khi lọc sâu)
  const brandsSet = new Set<string>();
  const socketsSet = new Set<string>();
  const ramTypesSet = new Set<string>();
  const capacitiesSet = new Set<string>();
  const wattagesSet = new Set<number>();
  const formFactorsSet = new Set<string>();
  let minP = Number.POSITIVE_INFINITY;
  let maxP = 0;

  for (const p of baseProducts) {
    brandsSet.add(p.brand);
    if (p.price < minP) minP = p.price;
    if (p.price > maxP) maxP = p.price;
    if (p.specs.socket) socketsSet.add(p.specs.socket);
    if (p.specs.supportedSockets) {
      p.specs.supportedSockets.forEach((s) => socketsSet.add(s));
    }
    if (p.specs.ramType) ramTypesSet.add(p.specs.ramType);
    if (p.specs.ramSupport) {
      p.specs.ramSupport.forEach((r) => ramTypesSet.add(r));
    }
    if (p.specs.capacity) capacitiesSet.add(p.specs.capacity);
    if (p.specs.wattage) wattagesSet.add(p.specs.wattage);
    if (p.specs.formFactor) formFactorsSet.add(p.specs.formFactor);
    if (p.specs.supportedFormFactors) {
      p.specs.supportedFormFactors.forEach((f) => formFactorsSet.add(f));
    }
  }

  const facets: ProductFacetsDTO = {
    brands: Array.from(brandsSet).sort(),
    sockets: Array.from(socketsSet).sort(),
    ramTypes: Array.from(ramTypesSet).sort(),
    capacities: Array.from(capacitiesSet).sort(),
    wattages: Array.from(wattagesSet).sort((a, b) => a - b),
    formFactors: Array.from(formFactorsSet).sort(),
    priceRange: {
      min: Number.isFinite(minP) ? minP : 0,
      max: maxP,
    },
  };

  // Áp dụng bộ lọc đa tiêu chí
  const qNorm = (filters.q ?? "").trim().toLowerCase();
  const brandNorm = normalizeFilter(filters.brand);
  const socketNorm = normalizeFilter(filters.socket);
  const ramTypeNorm = normalizeFilter(filters.ramType);
  const capacityNorm = normalizeFilter(filters.capacity);
  const wattageVal = filters.wattage ? Number(filters.wattage) : NaN;
  const formFactorNorm = normalizeFilter(filters.formFactor);

  let filtered = baseProducts.filter((p) => {
    if (qNorm) {
      const hay = [
        p.name,
        p.brand,
        p.sku,
        p.category.name,
        p.category.code,
        JSON.stringify(p.specs),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(qNorm)) return false;
    }

    if (brandNorm && normalizeFilter(p.brand) !== brandNorm) return false;

    if (socketNorm) {
      const s = normalizeFilter(p.specs.socket);
      const list = (p.specs.supportedSockets ?? []).map(normalizeFilter);
      if (s !== socketNorm && !list.includes(socketNorm)) return false;
    }

    if (ramTypeNorm) {
      const r = normalizeFilter(p.specs.ramType);
      const list = (p.specs.ramSupport ?? []).map(normalizeFilter);
      if (r !== ramTypeNorm && !list.includes(ramTypeNorm)) return false;
    }

    if (capacityNorm) {
      const c = normalizeFilter(p.specs.capacity);
      if (!c.includes(capacityNorm)) return false;
    }

    if (Number.isFinite(wattageVal) && wattageVal > 0) {
      if (p.specs.wattage !== wattageVal) return false;
    }

    if (formFactorNorm) {
      const ff = normalizeFilter(p.specs.formFactor);
      const list = (p.specs.supportedFormFactors ?? []).map(normalizeFilter);
      if (ff !== formFactorNorm && !list.includes(formFactorNorm)) return false;
    }

    const effectivePrice = p.flashSale ? p.flashSale.salePrice : p.price;
    if (typeof filters.minPrice === "number" && Number.isFinite(filters.minPrice) && effectivePrice < filters.minPrice) {
      return false;
    }
    if (typeof filters.maxPrice === "number" && Number.isFinite(filters.maxPrice) && effectivePrice > filters.maxPrice) {
      return false;
    }
    if (filters.inStock && p.stock <= 0) return false;

    return true;
  });

  // Sắp xếp
  const sort = filters.sort ?? "featured";
  filtered = [...filtered].sort((a, b) => {
    const priceA = a.flashSale ? a.flashSale.salePrice : a.price;
    const priceB = b.flashSale ? b.flashSale.salePrice : b.price;
    switch (sort) {
      case "price_asc":
        return priceA - priceB;
      case "price_desc":
        return priceB - priceA;
      case "rating":
        return b.ratingAvg - a.ratingAvg || b.reviewCount - a.reviewCount;
      case "discount": {
        const dA = a.originalPrice > priceA ? (a.originalPrice - priceA) / a.originalPrice : 0;
        const dB = b.originalPrice > priceB ? (b.originalPrice - priceB) / b.originalPrice : 0;
        return dB - dA;
      }
      case "newest":
        return 0; // Đã order theo createdAt desc từ DB
      default:
        // Ưu tiên còn hàng, flash sale và rating cao
        return (
          (b.stock > 0 ? 1 : 0) - (a.stock > 0 ? 1 : 0) ||
          (b.flashSale ? 1 : 0) - (a.flashSale ? 1 : 0) ||
          b.ratingAvg - a.ratingAvg
        );
    }
  });

  const page = Math.max(1, Number(filters.page ?? 1) || 1);
  const limit = Math.min(48, Math.max(1, Number(filters.limit ?? 16) || 16));
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;

  return {
    items: filtered.slice(start, start + limit),
    pagination: {
      page: safePage,
      limit,
      total,
      totalPages,
    },
    facets,
  };
}

export async function getProductDetailBySlug(slug: string) {
  const now = new Date();
  const row = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: true,
      flashSaleItems: {
        include: { flashSale: true },
      },
      reviews: {
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, fullName: true } },
          order: { select: { orderCode: true, createdAt: true } },
        },
      },
    },
  });

  if (!row || !row.isActive) return null;

  const relatedRows = await prisma.product.findMany({
    where: {
      categoryId: row.categoryId,
      isActive: true,
      id: { not: row.id },
    },
    include: {
      category: true,
      flashSaleItems: {
        include: { flashSale: true },
      },
    },
    orderBy: { ratingAvg: "desc" },
    take: 4,
  });

  return {
    product: serializeProduct(row, now),
    reviews: row.reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
      authorName: r.user.fullName,
      orderCode: r.order.orderCode,
    })),
    related: relatedRows.map((p) => serializeProduct(p, now)),
  };
}

export async function getActiveFlashSale(): Promise<FlashSaleActiveDTO | null> {
  const now = new Date();
  const sale = await prisma.flashSale.findFirst({
    where: {
      isActive: true,
      startAt: { lte: now },
      endAt: { gte: now },
    },
    orderBy: { endAt: "asc" },
    include: {
      items: {
        include: {
          product: {
            include: {
              category: true,
              flashSaleItems: { include: { flashSale: true } },
            },
          },
        },
        orderBy: { soldCount: "desc" },
      },
    },
  });

  if (!sale) return null;

  return {
    id: sale.id,
    name: sale.name,
    startAt: sale.startAt.toISOString(),
    endAt: sale.endAt.toISOString(),
    items: sale.items.map((item) => ({
      id: item.id,
      salePrice: Number(item.salePrice),
      stockLimit: item.stockLimit,
      soldCount: item.soldCount,
      product: serializeProduct(item.product, now),
    })),
  };
}

export async function getActiveCampaigns() {
  const now = new Date();
  const campaigns = await prisma.campaign.findMany({
    where: {
      isActive: true,
      startAt: { lte: now },
      endAt: { gte: now },
    },
    orderBy: { startAt: "desc" },
    take: 3,
  });
  return campaigns.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    bannerUrl: c.bannerUrl,
    description: c.description,
    utmCampaign: c.utmCampaign,
    discountBadge: c.discountBadge,
    endAt: c.endAt.toISOString(),
  }));
}

export async function getEligibleOrdersForReview(userId: string, productId: string) {
  const completedOrders = await prisma.order.findMany({
    where: {
      userId,
      status: "COMPLETED",
      items: { some: { productId } },
    },
    select: {
      id: true,
      orderCode: true,
      createdAt: true,
      reviews: {
        where: { userId, productId },
        select: { id: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return completedOrders
    .filter((o) => o.reviews.length === 0)
    .map((o) => ({
      id: o.id,
      orderCode: o.orderCode,
      createdAt: o.createdAt.toISOString(),
    }));
}
