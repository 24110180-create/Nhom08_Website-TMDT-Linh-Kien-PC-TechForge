import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { recordSecurityLog } from "@/lib/security-log";
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
async function handleForbidden(request: Request) {
  const requestUrl = new URL(request.url);

const originalPath =
  requestUrl.pathname !== "/api/auth/forbidden"
    ? requestUrl.pathname
    : "/admin";

  const user = getAuthUser(request);

  await recordSecurityLog({
    userId: user?.sub ?? null,
    eventType: "UNAUTHORIZED_RBAC_ACCESS",
    severity: "HIGH",
    request,
    details: {
      path: originalPath,
      role: user?.role ?? "ANONYMOUS",
      email: user?.email ?? null,
    },
  });

  if (originalPath.startsWith("/api/")) {
    return NextResponse.json(
      {
        success: false,
        error: "Bạn không có quyền truy cập tài nguyên quản trị này.",
        code: "FORBIDDEN",
      },
      { status: 403 },
    );
  }

  return new NextResponse(
    `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"/><title>403 Forbidden — TechForge PC</title></head><body style="background:#020617;color:#f8fafc;font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0"><div style="max-width:460px;padding:32px;border:1px solid #7f1d1d;background:#0f172a;border-radius:16px;text-align:center"><h1 style="color:#f87171;margin:0 0 8px">403 — Không có quyền truy cập</h1><p style="color:#cbd5e1;font-size:14px;line-height:1.5">Tài khoản <strong>${escapeHtml(user?.email ?? "hiện tại")}</strong> (vai trò <code>${escapeHtml(user?.role ?? "CUSTOMER")}</code>) không được phép truy cập <code>${escapeHtml(originalPath)}</code>. Sự cố đã được ghi nhận vào SecurityLog.</p><a href="/" style="display:inline-block;margin-top:16px;padding:10px 18px;background:#06b6d4;color:#020617;text-decoration:none;border-radius:8px;font-weight:700">Về trang chủ</a></div></body></html>`,
    {
      status: 403,
      headers: { "content-type": "text/html; charset=utf-8" },
    },
  );
}

export const GET = handleForbidden;
export const POST = handleForbidden;
export const PUT = handleForbidden;
export const PATCH = handleForbidden;
export const DELETE = handleForbidden;
