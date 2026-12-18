import { apiNotFound, apiServerError, apiSuccess } from "@/lib/api-response";
import prisma from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const product = await prisma.product.findUnique({
      where: { slug },
      include: { category: true, spec: true },
    });

    if (!product || !product.isActive) {
      return apiNotFound("Không tìm thấy linh kiện.");
    }

    // Find co-purchased products from historical orders
    const relatedOrderIds = await prisma.orderItem.findMany({
      where: { productId: product.id },
      select: { orderId: true },
      take: 40,
    });

    const orderIds = relatedOrderIds.map((r) => r.orderId);
    const coPurchasedGrouped =
      orderIds.length > 0
        ? await prisma.orderItem.groupBy({
            by: ["productId"],
            where: {
              orderId: { in: orderIds },
              productId: { not: product.id },
            },
            _count: { productId: true },
            orderBy: { _count: { productId: "desc" } },
            take: 4,
          })
        : [];

    const coIds = coPurchasedGrouped.map((x) => x.productId);
    const coProducts =
      coIds.length > 0
        ? await prisma.product.findMany({
            where: { id: { in: coIds }, isActive: true },
            include: { category: true },
          })
        : [];

    return apiSuccess({
      product: {
        ...product,
        salePrice: Number(product.salePrice),
        costPrice: Number(product.costPrice),
      },
      coPurchased: coProducts.map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        slug: p.slug,
        brand: p.brand,
        imageUrl: p.imageUrl,
        salePrice: Number(p.salePrice),
        ratingAvg: p.ratingAvg,
        reviewCount: p.reviewCount,
        categoryCode: p.category.code,
      })),
    });
  } catch (error) {
    console.error("[GET /api/products/[slug]]", error);
    return apiServerError();
  }
}
