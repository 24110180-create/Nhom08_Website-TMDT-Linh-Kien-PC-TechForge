import type { NextResponse } from "next/server";
import { apiForbidden, type ApiResponse } from "@/lib/api-response";
import { recordSecurityLog } from "@/lib/security-log";

/**
 * Strips HTML tags, angle brackets, control characters, and script URI prefixes
 * to protect stored/reflected user text fields against XSS.
 */
export function sanitizeText(value: string, maxLength = 500): string {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/[<>]/g, "")
    .replace(/javascript:/gi, "")
    .replace(/on\w+\s*=/gi, "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLength);
}

/**
 * Validates Origin/Referer header on mutating requests against Host / NEXT_PUBLIC_APP_URL
 * to defend against cross-site request forgery (CSRF).
 */
export function verifyCsrfOrigin(request: Request): {
  valid: boolean;
  origin: string | null;
  expectedHost: string | null;
} {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return { valid: true, origin: null, expectedHost: null };
  }

  const originHeader = request.headers.get("origin");
  const refererHeader = request.headers.get("referer");
  const hostHeader =
    request.headers.get("x-forwarded-host") || request.headers.get("host");

  const allowedHosts = new Set<string>();
  if (hostHeader) {
    allowedHosts.add(hostHeader.toLowerCase());
  }
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (appUrl) {
    try {
      allowedHosts.add(new URL(appUrl).host.toLowerCase());
    } catch {
      // ignore invalid URL
    }
  }

  // Allow non-browser / server-side requests that carry neither Origin nor Referer
  if (!originHeader && !refererHeader) {
    return { valid: true, origin: null, expectedHost: hostHeader };
  }

  const candidate = originHeader || refererHeader;
  if (!candidate) {
    return { valid: true, origin: null, expectedHost: hostHeader };
  }

  try {
    const candidateHost = new URL(candidate).host.toLowerCase();
    if (allowedHosts.size === 0 || allowedHosts.has(candidateHost)) {
      return { valid: true, origin: candidate, expectedHost: hostHeader };
    }
    return { valid: false, origin: candidate, expectedHost: hostHeader };
  } catch {
    return { valid: false, origin: candidate, expectedHost: hostHeader };
  }
}

export async function enforceCsrfOrigin(
  request: Request,
): Promise<NextResponse<ApiResponse<never>> | null> {
  const check = verifyCsrfOrigin(request);
  if (check.valid) return null;

  await recordSecurityLog({
    eventType: "CSRF_ORIGIN_MISMATCH",
    severity: "HIGH",
    request,
    details: {
      origin: check.origin,
      expectedHost: check.expectedHost,
      url: request.url,
    },
  });

  return apiForbidden("Yêu cầu bị từ chối do nguồn gốc (CSRF Origin) không hợp lệ.");
}
