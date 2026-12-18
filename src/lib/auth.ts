import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import type { NextResponse } from "next/server";
import type { Role } from "@/generated/prisma/enums";
import {
  apiForbidden,
  apiUnauthorized,
  type ApiResponse,
} from "@/lib/api-response";
import { recordSecurityLog } from "@/lib/security-log";

export const AUTH_COOKIE_NAME = "techforge_token";

export interface AuthTokenPayload {
  sub: string;
  email: string;
  fullName: string;
  role: Role;
}

const DEV_FALLBACK_JWT_SECRET = "techforge-pc-dev-only-jwt-secret-change-me";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim().length > 0) {
    return secret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET environment variable must be set in production.");
  }

  return DEV_FALLBACK_JWT_SECRET;
}

export async function hashPassword(plainText: string): Promise<string> {
  return bcrypt.hash(plainText, 10);
}

export async function verifyPassword(
  plainText: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(plainText, passwordHash);
}

export function signAuthToken(payload: AuthTokenPayload): string {
  const expiresIn = (process.env.JWT_EXPIRES_IN || "7d") as SignOptions["expiresIn"];
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (
      typeof decoded === "object" &&
      decoded !== null &&
      typeof decoded.sub === "string" &&
      typeof decoded.email === "string" &&
      typeof decoded.role === "string"
    ) {
      return {
        sub: decoded.sub,
        email: decoded.email,
        fullName: typeof decoded.fullName === "string" ? decoded.fullName : "",
        role: decoded.role as Role,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function extractTokenFromRequest(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token.length > 0) return token;
  }

  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const [rawName, ...rest] = part.trim().split("=");
    if (rawName === AUTH_COOKIE_NAME && rest.length > 0) {
      return decodeURIComponent(rest.join("="));
    }
  }

  return null;
}

export function getAuthUser(request: Request): AuthTokenPayload | null {
  const token = extractTokenFromRequest(request);
  if (!token) return null;
  return verifyAuthToken(token);
}

export function requireAuth(
  request: Request,
):
  | { user: AuthTokenPayload; errorResponse: null }
  | { user: null; errorResponse: NextResponse<ApiResponse<never>> } {
  const user = getAuthUser(request);
  if (!user) {
    return { user: null, errorResponse: apiUnauthorized() };
  }
  return { user, errorResponse: null };
}

export function requireRole(
  request: Request,
  allowedRoles: Role[],
):
  | { user: AuthTokenPayload; errorResponse: null }
  | { user: null; errorResponse: NextResponse<ApiResponse<never>> } {
  const auth = requireAuth(request);
  if (auth.errorResponse || !auth.user) {
    return auth;
  }

  if (!allowedRoles.includes(auth.user.role)) {
    return { user: null, errorResponse: apiForbidden() };
  }

  return { user: auth.user, errorResponse: null };
}

/**
 * RBAC check that logs unauthorized role escalation attempts into SecurityLog.
 */
export async function requireRoleWithAudit(
  request: Request,
  allowedRoles: Role[],
): Promise<
  | { user: AuthTokenPayload; errorResponse: null }
  | { user: null; errorResponse: NextResponse<ApiResponse<never>> }
> {
  const auth = requireAuth(request);
  if (auth.errorResponse || !auth.user) {
    return auth;
  }

  if (!allowedRoles.includes(auth.user.role)) {
    await recordSecurityLog({
      userId: auth.user.sub,
      eventType: "UNAUTHORIZED_RBAC_ACCESS",
      severity: "HIGH",
      request,
      details: {
        role: auth.user.role,
        requiredRoles: allowedRoles,
        path: new URL(request.url).pathname,
      },
    });
    return { user: null, errorResponse: apiForbidden() };
  }

  return { user: auth.user, errorResponse: null };
}
