import type { Prisma } from "@/generated/prisma/client";
import type { CategorySlot, PcBuildComponentInput } from "@/lib/compatibility";

export const productIncludeWithSpec = {
  category: {
    select: {
      id: true,
      code: true,
      name: true,
      slug: true,
    },
  },
  spec: true,
} satisfies Prisma.ProductInclude;

export type ProductWithCategoryAndSpec = Prisma.ProductGetPayload<{
  include: typeof productIncludeWithSpec;
}>;

export function serializeProduct(
  product: ProductWithCategoryAndSpec,
  includeCostPrice = false,
) {
  return {
    id: product.id,
    sku: product.sku,
    name: product.name,
    slug: product.slug,
    brand: product.brand,
    description: product.description,
    imageUrl: product.imageUrl,
    salePrice: Number(product.salePrice),
    ...(includeCostPrice ? { costPrice: Number(product.costPrice) } : {}),
    stockQty: product.stockQty,
    ratingAvg: product.ratingAvg,
    reviewCount: product.reviewCount,
    isActive: product.isActive,
    categoryId: product.categoryId,
    category: product.category,
    spec: product.spec
      ? {
          socket: product.spec.socket,
          ramType: product.spec.ramType,
          ramSlots: product.spec.ramSlots,
          maxRamGb: product.spec.maxRamGb,
          ramCapacityGb: product.spec.ramCapacityGb,
          tdpWatt: product.spec.tdpWatt,
          psuWattage: product.spec.psuWattage,
          formFactor: product.spec.formFactor,
          vgaLengthMm: product.spec.vgaLengthMm,
          caseMaxVgaMm: product.spec.caseMaxVgaMm,
          specJson: product.spec.specJson as Record<string, unknown> | null,
        }
      : null,
    createdAt: product.createdAt.toISOString(),
  };
}

export function toCompatibilityInput(
  product: ProductWithCategoryAndSpec,
  slotRole: CategorySlot,
  quantity = 1,
): PcBuildComponentInput {
  return {
    slotRole,
    quantity,
    name: product.name,
    salePrice: Number(product.salePrice),
    spec: product.spec
      ? {
          socket: product.spec.socket,
          ramType: product.spec.ramType,
          ramSlots: product.spec.ramSlots,
          maxRamGb: product.spec.maxRamGb,
          ramCapacityGb: product.spec.ramCapacityGb,
          tdpWatt: product.spec.tdpWatt,
          psuWattage: product.spec.psuWattage,
          formFactor: product.spec.formFactor,
          vgaLengthMm: product.spec.vgaLengthMm,
          caseMaxVgaMm: product.spec.caseMaxVgaMm,
          specJson: (product.spec.specJson as Record<string, unknown> | null) ?? null,
        }
      : null,
  };
}
