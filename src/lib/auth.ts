import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import type { Role } from "@/generated/prisma/client";
import { apiForbidden, apiUnauthorized } from "@/lib/api-response";
import prisma from "@/lib/prisma";
import { recordSecurityEvent } from "@/lib/security-log";

export const AUTH_COOKIE_NAME = "techforge_token";

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: Role;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: Role;
}

const DEV_JWT_FALLBACK = "techforge-pc-dev-jwt-secret-key-change-in-production-2026";

export function getJwtSecret(): string {
  const envSecret = process.env.JWT_SECRET?.trim();
  if (envSecret && envSecret !== "replace-with-a-strong-random-64-char-secret") {
    return envSecret;
  }
  return DEV_JWT_FALLBACK;
}

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, 10);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}

export function signAuthToken(payload: AuthTokenPayload): string {
  const expiresIn = (process.env.JWT_EXPIRES_IN?.trim() ||
    "7d") as jwt.SignOptions["expiresIn"];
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
      role: decoded.role,
    };
  } catch {
    return null;
  }
}

export function setAuthCookie(response: NextResponse, token: string): void {
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearAuthCookie(response: NextResponse): void {
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

async function extractToken(request?: NextRequest | Request): Promise<string | null> {
  if (request && "cookies" in request && typeof request.cookies?.get === "function") {
    return request.cookies.get(AUTH_COOKIE_NAME)?.value ?? null;
  }
  if (request) {
    const cookieHeader = request.headers.get("cookie") || "";
    const match = cookieHeader
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${AUTH_COOKIE_NAME}=`));
    if (match) {
      return decodeURIComponent(match.slice(AUTH_COOKIE_NAME.length + 1));
    }
  }
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE_NAME)?.value ?? null;
}

export async function getCurrentUser(
  request?: NextRequest | Request,
): Promise<AuthenticatedUser | null> {
  const token = await extractToken(request);
  if (!token) return null;

  const decoded = verifyAuthToken(token);
  if (!decoded) return null;

  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
    select: {
      id: true,
      email: true,
      fullName: true,
      phone: true,
      role: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) return null;

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    role: user.role,
  };
}

export async function requireAuth(request: NextRequest | Request) {
  const user = await getCurrentUser(request);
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
  context?: { path?: string },
) {
  const user = await getCurrentUser(request);
  if (!user) {
    await recordSecurityEvent({
      eventType: "UNAUTHORIZED_RBAC_ACCESS",
      severity: "MEDIUM",
      request,
      details: {
        reason: "UNAUTHENTICATED",
        requiredRoles: allowedRoles,
        path: context?.path ?? new URL(request.url).pathname,
      },
    });
    return {
      user: null,
      response: apiUnauthorized("Bạn cần đăng nhập để truy cập tài nguyên này."),
    };
  }

  if (!allowedRoles.includes(user.role)) {
    await recordSecurityEvent({
      userId: user.id,
      eventType: "UNAUTHORIZED_RBAC_ACCESS",
      severity: "HIGH",
      request,
      details: {
        reason: "INSUFFICIENT_ROLE",
        userRole: user.role,
        requiredRoles: allowedRoles,
        path: context?.path ?? new URL(request.url).pathname,
      },
    });
    return {
      user: null,
      response: apiForbidden("Tài khoản của bạn không có quyền thực hiện thao tác này."),
    };
  }

  return { user, response: null };
}
