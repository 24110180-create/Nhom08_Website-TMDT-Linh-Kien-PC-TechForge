import { apiServerError, apiSuccess } from "@/lib/api-response";
import { getActiveFlashSale } from "@/lib/catalog";

export async function GET() {
  try {
    const flashSale = await getActiveFlashSale();
    return apiSuccess({ flashSale });
  } catch {
    return apiServerError("Không thể tải chương trình Flash Sale.");
  }
}
