import { apiServerError, apiSuccess } from "@/lib/api-response";
import { getCategoriesWithCounts } from "@/lib/catalog";

export async function GET() {
  try {
    const categories = await getCategoriesWithCounts();
    return apiSuccess({ categories });
  } catch {
    return apiServerError("Không thể tải danh sách danh mục.");
  }
}
