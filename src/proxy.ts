import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "@/lib/auth";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAnalyticsApi = pathname.startsWith("/api/analytics");
  const isAdminPage = pathname.startsWith("/admin");

  if (!isAnalyticsApi && !isAdminPage) {
    return NextResponse.next();
  }

  const token =
    request.cookies.get(AUTH_COOKIE_NAME)?.value ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();

  const user = token ? verifyAuthToken(token) : null;

  if (!user) {
    if (isAnalyticsApi) {
      return NextResponse.json(
        {
          success: false,
          error: "Bạn cần đăng nhập để truy cập API phân tích.",
          code: "UNAUTHORIZED",
        },
        { status: 401 },
      );
    }

    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const isStaffAllowedRoute =
    pathname.startsWith("/admin/products") || pathname.startsWith("/admin/orders");

  const allowed =
    user.role === "ADMIN" || (isStaffAllowedRoute && user.role === "STAFF");

  if (!allowed) {
    const forbiddenUrl = new URL("/api/auth/forbidden", request.url);
    forbiddenUrl.searchParams.set("path", pathname);
    return NextResponse.rewrite(forbiddenUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/analytics/:path*"],
};
