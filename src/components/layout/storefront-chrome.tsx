"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";

function StorefrontChromeInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) {
    return null;
  }
  return <>{children}</>;
}

export function StorefrontChrome({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<>{children}</>}>
      <StorefrontChromeInner>{children}</StorefrontChromeInner>
    </Suspense>
  );
}
