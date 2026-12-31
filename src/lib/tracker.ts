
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
const SESSION_ACTIVITY_KEY = "techforge_session_activity";
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

const UTM_SOURCE_KEY = "techforge_utm_source";
const UTM_MEDIUM_KEY = "techforge_utm_medium";
const UTM_CAMPAIGN_KEY = "techforge_utm_campaign";
const UTM_SESSION_KEY = "techforge_utm_session_id";

type UtmParams = {
  utmSource: string;
  utmMedium: string | null;
  utmCampaign: string | null;
};

let memorySessionId: string | null = null;
let memoryLastActivity = 0;

let memoryUtmSessionId: string | null = null;
let memoryUtm: UtmParams = {
  utmSource: "direct",
  utmMedium: null,
  utmCampaign: null,
};

function createSessionId(): string {
  return `sess_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

export function getOrCreateSessionId(): string {
  if (typeof window === "undefined") {
    return "ssr_session";
  }

  const now = Date.now();

  try {
    let sid = localStorage.getItem(SESSION_KEY);

    const lastActivity = Number(
      localStorage.getItem(SESSION_ACTIVITY_KEY) || 0,
    );

    const expired =
      !Number.isFinite(lastActivity) ||
      lastActivity <= 0 ||
      now < lastActivity ||
      now - lastActivity >= SESSION_TIMEOUT_MS;

    if (!sid || expired) {
      sid = createSessionId();
    }

    localStorage.setItem(SESSION_KEY, sid);
    localStorage.setItem(
      SESSION_ACTIVITY_KEY,
      String(now),
    );

    memorySessionId = sid;
    memoryLastActivity = now;

    return sid;
  } catch {
    if (
      !memorySessionId ||
      now < memoryLastActivity ||
      now - memoryLastActivity >= SESSION_TIMEOUT_MS
    ) {
      memorySessionId = createSessionId();
    }

    memoryLastActivity = now;

    return memorySessionId;
  }
}

export function captureUtmParams(): UtmParams {
  if (typeof window === "undefined") {
    return {
      utmSource: "direct",
      utmMedium: null,
      utmCampaign: null,
    };
  }

  const sessionId = getOrCreateSessionId();

  const params = new URLSearchParams(
    window.location.search,
  );

  const urlSource = params.get("utm_source");
  const urlMedium = params.get("utm_medium");
  const urlCampaign = params.get("utm_campaign");

  try {
    const storedSessionId =
      sessionStorage.getItem(UTM_SESSION_KEY);

    if (storedSessionId !== sessionId) {
      sessionStorage.removeItem(UTM_SOURCE_KEY);
      sessionStorage.removeItem(UTM_MEDIUM_KEY);
      sessionStorage.removeItem(UTM_CAMPAIGN_KEY);

      sessionStorage.setItem(
        UTM_SESSION_KEY,
        sessionId,
      );
    }

    if (!sessionStorage.getItem(UTM_SOURCE_KEY)) {
      sessionStorage.setItem(
        UTM_SOURCE_KEY,
        urlSource || "direct",
      );

      if (urlMedium) {
        sessionStorage.setItem(
          UTM_MEDIUM_KEY,
          urlMedium,
        );
      }

      if (urlCampaign) {
        sessionStorage.setItem(
          UTM_CAMPAIGN_KEY,
          urlCampaign,
        );
      }
    }

    const utm: UtmParams = {
      utmSource:
        sessionStorage.getItem(UTM_SOURCE_KEY) ||
        "direct",
      utmMedium:
        sessionStorage.getItem(UTM_MEDIUM_KEY),
      utmCampaign:
        sessionStorage.getItem(UTM_CAMPAIGN_KEY),
    };

    memoryUtmSessionId = sessionId;
    memoryUtm = utm;

    return utm;
  } catch {
    if (memoryUtmSessionId !== sessionId) {
      memoryUtmSessionId = sessionId;

      memoryUtm = {
        utmSource: urlSource || "direct",
        utmMedium: urlMedium,
        utmCampaign: urlCampaign,
      };
    }

    return memoryUtm;
  }
}

export function detectDeviceType():
  | "Desktop"
  | "Mobile"
  | "Tablet" {
  if (typeof window === "undefined") {
    return "Desktop";
  }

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

    const pagePath =
      options.pagePath ?? window.location.pathname;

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
        ...(utm.utmMedium
          ? { utmMedium: utm.utmMedium }
          : {}),
      },
    };

    void fetch("/api/events", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // Tracking must never interrupt user flow.
    });
  } catch {
    // Ignore tracking errors.
  }
}
