import { apiNotFound, apiServerError, apiSuccess } from "@/lib/api-response";
import { evaluatePcBuild, type ProductSpecsJson } from "@/lib/compatibility";
import prisma from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await context.params;
    const build = await prisma.pcBuild.findUnique({
      where: { shareCode: code.trim().toUpperCase() },
      include: {
        items: {
          include: {
            product: {
              include: { category: true },
            },
          },
        },
      },
    });

    if (!build) {
      return apiNotFound("Không tìm thấy cấu hình PC với mã chia sẻ này.");
    }

    const items = build.items.map((it) => ({
      slotCode: it.slotCode,
      quantity: it.quantity,
      product: {
        id: it.product.id,
        sku: it.product.sku,
        name: it.product.name,
        slug: it.product.slug,
        brand: it.product.brand,
        price: Number(it.product.price),
        originalPrice: Number(it.product.originalPrice),
        stock: it.product.stock,
        imageUrl: it.product.imageUrl,
        specs: (it.product.specs ?? {}) as ProductSpecsJson,
        categoryCode: it.product.category.code,
        categoryName: it.product.category.name,
      },
    }));

    const evaluation = evaluatePcBuild(
      items.map((it) => ({
        slotCode: it.slotCode,
        name: it.product.name,
        price: it.product.price,
        quantity: it.quantity,
        specs: it.product.specs,
      })),
    );

    return apiSuccess({
      build: {
        id: build.id,
        shareCode: build.shareCode,
        name: build.name,
        segment: build.segment,
        totalPrice: Number(build.totalPrice),
        totalTdp: build.totalTdp,
        isCompatible: build.isCompatible,
        createdAt: build.createdAt.toISOString(),
        items,
        evaluation,
      },
    });
  } catch {
    return apiServerError("Không thể tải cấu hình chia sẻ.");
  }
}
