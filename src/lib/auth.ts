import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import type { Role } from "@/generated/prisma/client";
import { apiForbidden, apiUnauthorized } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import prisma from "@/lib/prisma";

export const AUTH_COOKIE_NAME = "pc_auth_token";
export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const LOCK_DURATION_MINUTES = 15;

export interface AuthTokenPayload {
  sub: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: Role;
}

const DEV_JWT_FALLBACK = "techforge-pc-ecom430984-dev-jwt-secret-key-2026";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret && secret !== "replace-with-a-strong-random-64-char-jwt-secret") {
    return secret;
  }
  return DEV_JWT_FALLBACK;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function signAuthToken(payload: AuthTokenPayload): string {
  const expiresIn = (process.env.JWT_EXPIRES_IN?.trim() || "7d") as SignOptions["expiresIn"];
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as jwt.JwtPayload &
      Partial<AuthTokenPayload>;
    if (!decoded.sub || !decoded.email || !decoded.role) return null;
    return {
      sub: decoded.sub,
      email: decoded.email,
      fullName: decoded.fullName || "",
      role: decoded.role,
    };
  } catch {
    return null;
  }
}

function shouldUseSecureCookie(request?: Request): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  if (request) {
    const proto = request.headers.get("x-forwarded-proto");
    if (proto) return proto.split(",")[0].trim() === "https";
    try {
      return new URL(request.url).protocol === "https:";
    } catch {
      return false;
    }
  }
  return Boolean(process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://"));
}

export function setAuthCookie(response: NextResponse, token: string, request?: Request): void {
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(request),
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearAuthCookie(response: NextResponse, request?: Request): void {
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(request),
    path: "/",
    maxAge: 0,
  });
}

async function readTokenFromRequest(request?: NextRequest | Request): Promise<string | null> {
  if (request && "cookies" in request && typeof request.cookies?.get === "function") {
    return request.cookies.get(AUTH_COOKIE_NAME)?.value ?? null;
  }
  if (request) {
    const headerToken = request.headers.get("authorization");
    if (headerToken?.toLowerCase().startsWith("bearer ")) {
      return headerToken.slice(7).trim();
    }
    const cookieHeader = request.headers.get("cookie") || "";
    const match = cookieHeader
      .split(";")
      .map((s) => s.trim())
      .find((s) => s.startsWith(`${AUTH_COOKIE_NAME}=`));
    if (match) {
      return decodeURIComponent(match.slice(AUTH_COOKIE_NAME.length + 1));
    }
  }
  const store = await cookies();
  return store.get(AUTH_COOKIE_NAME)?.value ?? null;
}

export async function getSessionUser(
  request?: NextRequest | Request,
): Promise<SessionUser | null> {
  const token = await readTokenFromRequest(request);
  if (!token) return null;
  const payload = verifyAuthToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      email: true,
      fullName: true,
      phone: true,
      role: true,
      lockedUntil: true,
    },
  });
  if (!user) return null;
  // Thu hồi phiên JWT ngay lập tức nếu tài khoản đang bị khóa (brute-force hoặc khóa bởi Admin)
  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
    return null;
  }
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    role: user.role,
  };
}

export async function requireAuth(request: NextRequest | Request) {
  const user = await getSessionUser(request);
  if (!user) {
    return {
      user: null,
      response: apiUnauthorized("Bạn cần đăng nhập để thực hiện thao tác này."),
    };
  }
  return { user, response: null };
}

export async function requireRole(
  request: NextRequest | Request,
  allowedRoles: Role[],
  targetResource?: string,
) {
  const user = await getSessionUser(request);
  const resource = targetResource ?? new URL(request.url).pathname;

  if (!user) {
    await recordAuditLog({
      action: "RBAC_UNAUTHORIZED",
      targetResource: resource,
      request,
      status: "WARNING",
      details: `Truy cập chưa đăng nhập vào tài nguyên yêu cầu quyền: ${allowedRoles.join(", ")}`,
    });
    return {
      user: null,
      response: apiUnauthorized("Bạn cần đăng nhập để truy cập tài nguyên này."),
    };
  }

  if (!allowedRoles.includes(user.role)) {
    await recordAuditLog({
      userId: user.id,
      role: user.role,
      action: "RBAC_FORBIDDEN",
      targetResource: resource,
      request,
      status: "FAILURE",
      details: `Role ${user.role} bị chặn khi truy cập tài nguyên yêu cầu: ${allowedRoles.join(", ")}`,
    });
    return {
      user: null,
      response: apiForbidden("Bạn không có quyền truy cập khu vực này."),
    };
  }

  return { user, response: null };
}
