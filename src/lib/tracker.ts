"use client";

export type TrackableEventName =
  | "page_view"
  | "product_view"
  | "build_pc_start"
  | "build_pc_complete"
  | "build_pc_share"
  | "add_to_cart"
  | "begin_checkout"
  | "purchase";

const SESSION_KEY = "techforge_session_id";
const UTM_SOURCE_KEY = "techforge_utm_source";
const UTM_MEDIUM_KEY = "techforge_utm_medium";
const UTM_CAMPAIGN_KEY = "techforge_utm_campaign";

export function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "ssr_session";
  try {
    let sid = localStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return `sess_${Date.now().toString(36)}`;
  }
}

export function captureUtmParams(): {
  utmSource: string;
  utmMedium: string | null;
  utmCampaign: string | null;
} {
  if (typeof window === "undefined") {
    return { utmSource: "direct", utmMedium: null, utmCampaign: null };
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const urlSource = params.get("utm_source");
    const urlMedium = params.get("utm_medium");
    const urlCampaign = params.get("utm_campaign");

    if (urlSource) sessionStorage.setItem(UTM_SOURCE_KEY, urlSource);
    if (urlMedium) sessionStorage.setItem(UTM_MEDIUM_KEY, urlMedium);
    if (urlCampaign) sessionStorage.setItem(UTM_CAMPAIGN_KEY, urlCampaign);

    return {
      utmSource: sessionStorage.getItem(UTM_SOURCE_KEY) || "direct",
      utmMedium: sessionStorage.getItem(UTM_MEDIUM_KEY),
      utmCampaign: sessionStorage.getItem(UTM_CAMPAIGN_KEY),
    };
  } catch {
    return { utmSource: "direct", utmMedium: null, utmCampaign: null };
  }
}

export function detectDeviceType(): "Desktop" | "Mobile" | "Tablet" {
  if (typeof window === "undefined") return "Desktop";
  const w = window.innerWidth;
  if (w < 640) return "Mobile";
  if (w < 1024) return "Tablet";
  return "Desktop";
}

export function trackEvent(
  eventName: TrackableEventName,
  options: {
    pagePath?: string;
    productId?: string;
    metadata?: Record<string, unknown>;
  } = {},
): void {
  if (typeof window === "undefined") return;

  try {
    const sessionId = getOrCreateSessionId();
    const utm = captureUtmParams();
    const deviceType = detectDeviceType();
    const pagePath = options.pagePath ?? window.location.pathname;

    const payload = {
      sessionId,
      eventName,
      pagePath,
      productId: options.productId,
      utmSource: utm.utmSource,
      utmCampaign: utm.utmCampaign,
      deviceType,
      metadata: {
        ...(options.metadata ?? {}),
        ...(utm.utmMedium ? { utmMedium: utm.utmMedium } : {}),
      },
    };

    void fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // tracking must never interrupt user flow
    });
  } catch {
    // ignore
  }
}
