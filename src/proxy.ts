import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "@/lib/auth";

function addSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return response;
}

/**
 * Next.js 16 Proxy — Chặn sớm truy cập trái phép theo RBAC 3 role (CUSTOMER / STAFF / ADMIN):
 * - /account/*          : yêu cầu đăng nhập
 * - /admin/operations/* : chỉ STAFF & ADMIN
 * - /admin/dashboard/*  : chỉ ADMIN (STAFF bị chặn 403)
 * - /api/admin/operations/* : chỉ STAFF & ADMIN (401/403 JSON)
 * - /api/admin/bi/* & /api/admin/(users|campaigns|vouchers|flash-sales|audit-logs)/* : chỉ ADMIN
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isAccountPage = pathname.startsWith("/account");
  const isAdminOpsPage =
    pathname.startsWith("/admin/operations") ||
    pathname.startsWith("/admin/profile");
  const isAdminDashboardPage =
    pathname.startsWith("/admin/dashboard") || pathname === "/admin";
  const isAdminOpsApi =
    pathname.startsWith("/api/admin/operations") ||
    pathname.startsWith("/api/admin/profile") ||
    pathname.startsWith("/api/admin/shared");
  const isAdminOnlyApi =
    pathname.startsWith("/api/admin/bi") ||
    pathname.startsWith("/api/admin/users") ||
    pathname.startsWith("/api/admin/campaigns") ||
    pathname.startsWith("/api/admin/vouchers") ||
    pathname.startsWith("/api/admin/flash-sales") ||
    pathname.startsWith("/api/admin/audit-logs");

  const isProtected =
    isAccountPage ||
    isAdminOpsPage ||
    isAdminDashboardPage ||
    isAdminOpsApi ||
    isAdminOnlyApi;

  if (!isProtected) {
    return addSecurityHeaders(NextResponse.next());
  }

  const token =
    request.cookies.get(AUTH_COOKIE_NAME)?.value ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const payload = token ? verifyAuthToken(token) : null;

  if (!payload) {
    if (isAdminOpsApi || isAdminOnlyApi) {
      return addSecurityHeaders(
        NextResponse.json(
          {
            success: false,
            error: "Bạn cần đăng nhập để truy cập API quản trị.",
            code: "UNAUTHORIZED",
          },
          { status: 401 },
        ),
      );
    }

    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return addSecurityHeaders(NextResponse.redirect(loginUrl));
  }

  const role = payload.role;
  const isAllowed = isAccountPage
    ? true
    : isAdminOpsPage || isAdminOpsApi
      ? role === "STAFF" || role === "ADMIN"
      : role === "ADMIN";

  if (!isAllowed) {
    if (isAdminOpsApi || isAdminOnlyApi) {
      return addSecurityHeaders(
        NextResponse.json(
          {
            success: false,
            error: `Quyền ${role} không được phép truy cập khu vực này.`,
            code: "FORBIDDEN",
          },
          { status: 403 },
        ),
      );
    }

    const target = role === "STAFF" ? "/admin/operations" : "/account";
    const redirectUrl = new URL(target, request.url);
    redirectUrl.searchParams.set("error", "forbidden");
    return addSecurityHeaders(NextResponse.redirect(redirectUrl));
  }

  return addSecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    "/account/:path*",
    "/admin/:path*",
    "/api/admin/:path*",
  ],
};
