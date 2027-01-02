import type { NextRequest } from "next/server";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

/**
 * Endpoint CHỈ XEM (Read-Only) dùng chung cho STAFF và ADMIN
 * để nhân viên nắm chương trình Khuyến mãi, Flash Sale & Voucher đang chạy khi tư vấn khách.
 */
export async function GET(request: NextRequest) {
  const { response } = await requireRole(
    request,
    ["STAFF", "ADMIN"],
    "/api/admin/shared/promotions",
  );
  if (response) return response;

  try {
    const now = new Date();
    const [vouchers, flashSales, campaigns] = await Promise.all([
      prisma.voucher.findMany({
        where: { isActive: true, endAt: { gte: now } },
        include: { category: { select: { name: true, code: true } } },
        orderBy: { endAt: "asc" },
      }),
      prisma.flashSale.findMany({
        where: { isActive: true, endAt: { gte: now } },
        include: {
          items: {
            include: {
              product: { select: { sku: true, name: true, price: true, imageUrl: true } },
            },
          },
        },
        orderBy: { startAt: "asc" },
      }),
      prisma.campaign.findMany({
        where: { isActive: true, endAt: { gte: now } },
        orderBy: { startAt: "desc" },
      }),
    ]);

    return apiSuccess({
      readOnly: true,
      vouchers: vouchers.map((v) => ({
        id: v.id,
        code: v.code,
        discountType: v.discountType,
        discountValue: Number(v.discountValue),
        minOrderAmount: Number(v.minOrderAmount),
        maxDiscount: v.maxDiscount ? Number(v.maxDiscount) : null,
        categoryName: v.category?.name ?? "Toàn bộ sản phẩm",
        usageLimit: v.usageLimit,
        usedCount: v.usedCount,
        remainingUses: Math.max(0, v.usageLimit - v.usedCount),
        startAt: v.startAt.toISOString(),
        endAt: v.endAt.toISOString(),
      })),
      flashSales: flashSales.map((fs) => ({
        id: fs.id,
        name: fs.name,
        startAt: fs.startAt.toISOString(),
        endAt: fs.endAt.toISOString(),
        items: fs.items.map((it) => ({
          id: it.id,
          sku: it.product.sku,
          name: it.product.name,
          imageUrl: it.product.imageUrl,
          regularPrice: Number(it.product.price),
          salePrice: Number(it.salePrice),
          stockLimit: it.stockLimit,
          soldCount: it.soldCount,
          remainingSlots: Math.max(0, it.stockLimit - it.soldCount),
        })),
      })),
      campaigns: campaigns.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        utmCampaign: c.utmCampaign,
        discountBadge: c.discountBadge,
        description: c.description,
        startAt: c.startAt.toISOString(),
        endAt: c.endAt.toISOString(),
      })),
    });
  } catch {
    return apiServerError("Không thể tải thông tin khuyến mãi đang chạy.");
  }
}
