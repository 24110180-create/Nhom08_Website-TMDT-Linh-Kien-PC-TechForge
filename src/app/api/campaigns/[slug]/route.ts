import { apiNotFound, apiServerError, apiSuccess } from "@/lib/api-response";
import { queryProducts } from "@/lib/catalog";
import prisma from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const campaign = await prisma.campaign.findUnique({ where: { slug } });
    if (!campaign || !campaign.isActive) {
      return apiNotFound("Không tìm thấy chiến dịch.");
    }
    const products = await queryProducts({ sort: "discount", limit: 8 });
    return apiSuccess({
      campaign: {
        id: campaign.id,
        slug: campaign.slug,
        name: campaign.name,
        bannerUrl: campaign.bannerUrl,
        description: campaign.description,
        utmCampaign: campaign.utmCampaign,
        discountBadge: campaign.discountBadge,
        startAt: campaign.startAt.toISOString(),
        endAt: campaign.endAt.toISOString(),
      },
      products: products.items,
    });
  } catch {
    return apiServerError("Không thể tải thông tin chiến dịch.");
  }
}
