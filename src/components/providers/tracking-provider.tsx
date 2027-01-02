"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const SESSION_COOKIE = "tf_session_id";

function getOrCreateSessionId(): string {
  const existing = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${SESSION_COOKIE}=`))
    ?.split("=")[1];
  if (existing) return existing;
  const generated = `tf_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
  document.cookie = `${SESSION_COOKIE}=${generated}; Path=/; Max-Age=${60 * 60 * 24 * 30}; SameSite=Lax`;
  return generated;
}

function getCookieValue(name: string): string | null {
  const row = document.cookie.split("; ").find((r) => r.startsWith(`${name}=`));
  return row ? decodeURIComponent(row.split("=")[1] ?? "") : null;
}

function setUtmCookie(name: string, val: string) {
  document.cookie = `${name}=${encodeURIComponent(val)}; Path=/; Max-Age=${60 * 60 * 24 * 7}; SameSite=Lax`;
}

function clearUtmCookie(name: string) {
  document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
}

function normalizeUtm(raw: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase().slice(0, 100);
  return cleaned.length > 0 ? cleaned : null;
}

export function trackClientEvent(
  eventType:
    | "page_view"
    | "product_view"
    | "build_pc_start"
    | "add_to_cart"
    | "begin_checkout"
    | "purchase",
  productId?: string | null,
) {
  if (typeof window === "undefined") return;
  const sessionId = getOrCreateSessionId();
  const payload = {
    eventType,
    sessionId,
    productId: productId ?? null,
    utmSource: getCookieValue("tf_utm_source"),
    utmMedium: getCookieValue("tf_utm_medium"),
    utmCampaign: getCookieValue("tf_utm_campaign"),
    deviceType: window.innerWidth < 768 ? "Mobile" : "Desktop",
  };
  void fetch("/api/tracking/event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => undefined);
}

export function TrackingProvider() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    // Không track các trang quản trị nội bộ
    if (pathname.startsWith("/admin")) return;

    const utmSource = normalizeUtm(searchParams.get("utm_source"));
    const utmMedium = normalizeUtm(searchParams.get("utm_medium"));
    const utmCampaign = normalizeUtm(searchParams.get("utm_campaign"));

    // Khi URL có bất kỳ tham số UTM mới nào, thay thế nguyên bộ 3 cookie
    // để tránh dữ liệu chiến dịch cũ (last-touch) dính sang nguồn mới.
    if (utmSource || utmMedium || utmCampaign) {
      if (utmSource) setUtmCookie("tf_utm_source", utmSource);
      else clearUtmCookie("tf_utm_source");

      if (utmMedium) setUtmCookie("tf_utm_medium", utmMedium);
      else clearUtmCookie("tf_utm_medium");

      if (utmCampaign) setUtmCookie("tf_utm_campaign", utmCampaign);
      else clearUtmCookie("tf_utm_campaign");
    }

    trackClientEvent("page_view");

    if (pathname.startsWith("/products/") && pathname.length > "/products/".length) {
      trackClientEvent("product_view");
    } else if (pathname.startsWith("/build-pc")) {
      trackClientEvent("build_pc_start");
    } else if (pathname.startsWith("/checkout")) {
      trackClientEvent("begin_checkout");
    }
  }, [pathname, searchParams]);

  return null;
}
