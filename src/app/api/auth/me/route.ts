import type { NextRequest } from "next/server";
import { apiServerError, apiSuccess, apiUnauthorized } from "@/lib/api-response";
import { getSessionUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser(request);
    if (!user) {
      return apiUnauthorized("Bạn chưa đăng nhập.");
    }
    return apiSuccess({ user });
  } catch {
    return apiServerError("Không thể kiểm tra phiên đăng nhập.");
  }
}
