import type { NextRequest } from "next/server";
import { apiServerError, apiSuccess, apiUnauthorized } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return apiUnauthorized("Chưa đăng nhập.");
    }
    return apiSuccess({ user });
  } catch {
    return apiServerError("Không thể kiểm tra phiên đăng nhập.");
  }
}
