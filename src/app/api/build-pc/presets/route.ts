import { apiServerError, apiSuccess } from "@/lib/api-response";
import { evaluatePcBuild, type ProductSpecsJson } from "@/lib/compatibility";
import { BUILD_PRESETS } from "@/lib/presets";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const allSkus = Array.from(
      new Set(BUILD_PRESETS.flatMap((preset) => Object.values(preset.skus).filter(Boolean) as string[])),
    );
    const products = await prisma.product.findMany({
      where: { sku: { in: allSkus }, isActive: true },
      include: { category: true },
    });
    const bySku = new Map(products.map((p) => [p.sku, p]));

    const presets = BUILD_PRESETS.map((preset) => {
      const items = Object.entries(preset.skus)
        .map(([slotCode, sku]) => {
          const p = sku ? bySku.get(sku) : undefined;
          if (!p) return null;
          return {
            slotCode: p.category.code,
            quantity: 1,
            product: {
              id: p.id,
              sku: p.sku,
              name: p.name,
              slug: p.slug,
              brand: p.brand,
              price: Number(p.price),
              originalPrice: Number(p.originalPrice),
              stock: p.stock,
              imageUrl: p.imageUrl,
              specs: (p.specs ?? {}) as ProductSpecsJson,
              categoryCode: p.category.code,
              categoryName: p.category.name,
            },
            expectedSlot: slotCode,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const check = evaluatePcBuild(
        items.map((item) => ({
          slotCode: item.slotCode,
          name: item.product.name,
          price: item.product.price,
          quantity: item.quantity,
          specs: item.product.specs,
        })),
      );

      return {
        id: preset.id,
        name: preset.name,
        tagline: preset.tagline,
        targetBudgetLabel: preset.targetBudgetLabel,
        badge: preset.badge,
        totalPrice: check.totalPrice,
        estimatedTdp: check.estimatedTdp,
        isCompatible: check.isCompatible,
        items: items.map(({ slotCode, quantity, product }) => ({
          slotCode,
          quantity,
          product,
        })),
      };
    });

    return apiSuccess({ presets });
  } catch {
    return apiServerError("Không thể tải các cấu hình PC mẫu.");
  }
}
