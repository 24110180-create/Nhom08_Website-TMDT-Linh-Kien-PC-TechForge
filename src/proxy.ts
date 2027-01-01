import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "@/lib/auth";
import { recordSecurityEvent } from "@/lib/security-log";

function applySecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAnalyticsApi = pathname.startsWith("/api/analytics");
  const isAdminPage = pathname.startsWith("/admin");

  if (!isAnalyticsApi && !isAdminPage) {
    return applySecurityHeaders(NextResponse.next());
  }

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? verifyAuthToken(token) : null;

  if (!payload) {
    await recordSecurityEvent({
      eventType: "UNAUTHORIZED_RBAC_ACCESS",
      severity: "MEDIUM",
      request,
      details: { reason: "MISSING_OR_INVALID_TOKEN", path: pathname },
    });

    if (isAnalyticsApi) {
      return applySecurityHeaders(
        NextResponse.json(
          {
            success: false,
            data: null,
            error: {
              code: "UNAUTHORIZED",
              message: "Bạn cần đăng nhập tài khoản ADMIN để truy cập API phân tích.",
            },
          },
          { status: 401 },
        ),
      );
    }

    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return applySecurityHeaders(NextResponse.redirect(loginUrl));
  }

  const isDashboardRoute = pathname.startsWith("/admin/dashboard") || isAnalyticsApi;
  const allowed = isDashboardRoute
    ? payload.role === "ADMIN"
    : payload.role === "ADMIN" || payload.role === "STAFF";

  if (!allowed) {
    await recordSecurityEvent({
      userId: payload.sub,
      eventType: "UNAUTHORIZED_RBAC_ACCESS",
      severity: "HIGH",
      request,
      details: {
        reason: "FORBIDDEN_ROLE",
        userRole: payload.role,
        path: pathname,
      },
    });

    if (isAnalyticsApi) {
      return applySecurityHeaders(
        NextResponse.json(
          {
            success: false,
            data: null,
            error: {
              code: "FORBIDDEN",
              message: "Chỉ tài khoản ADMIN mới được phép truy cập /api/analytics.",
            },
          },
          { status: 403 },
        ),
      );
    }

    const homeUrl = new URL("/", request.url);
    homeUrl.searchParams.set("error", "forbidden");
    return applySecurityHeaders(NextResponse.redirect(homeUrl));
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/analytics/:path*",
  ],
};
