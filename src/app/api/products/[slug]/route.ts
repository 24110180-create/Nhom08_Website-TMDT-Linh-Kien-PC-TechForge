import { apiNotFound, apiServerError, apiSuccess } from "@/lib/api-response";
import { getProductDetailBySlug } from "@/lib/catalog";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const data = await getProductDetailBySlug(slug);
    if (!data) {
      return apiNotFound("Không tìm thấy sản phẩm.");
    }
    return apiSuccess(data);
  } catch {
    return apiServerError("Không thể tải thông tin sản phẩm.");
  }
}
