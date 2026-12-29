import type { NextRequest } from "next/server";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { queryProducts } from "@/lib/catalog";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const minPriceRaw = sp.get("minPrice");
    const maxPriceRaw = sp.get("maxPrice");

    const result = await queryProducts({
      category: sp.get("category") ?? undefined,
      q: sp.get("q") ?? undefined,
      brand: sp.get("brand") ?? undefined,
      socket: sp.get("socket") ?? undefined,
      ramType: sp.get("ramType") ?? undefined,
      capacity: sp.get("capacity") ?? undefined,
      wattage: sp.get("wattage") ?? undefined,
      formFactor: sp.get("formFactor") ?? undefined,
      minPrice: minPriceRaw !== null && minPriceRaw !== "" ? Number(minPriceRaw) : undefined,
      maxPrice: maxPriceRaw !== null && maxPriceRaw !== "" ? Number(maxPriceRaw) : undefined,
      inStock: sp.get("inStock") === "true" || sp.get("inStock") === "1",
      sort: sp.get("sort") ?? undefined,
      page: sp.get("page") ? Number(sp.get("page")) : 1,
      limit: sp.get("limit") ? Number(sp.get("limit")) : 16,
    });

    return apiSuccess(result);
  } catch {
    return apiServerError("Không thể tải danh sách sản phẩm.");
  }
}
