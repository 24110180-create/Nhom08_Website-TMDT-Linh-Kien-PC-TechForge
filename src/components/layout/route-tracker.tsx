"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { captureUtmParams, trackEvent } from "@/lib/tracker";

export function RouteTracker() {
  const pathname = usePathname();

  useEffect(() => {
    captureUtmParams();
    trackEvent("page_view", { pagePath: pathname });
  }, [pathname]);

  return null;
}
