"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ThemeProvider as NextThemesProvider } from "next-themes";

export type PaletteKey = "auto" | "rose" | "emerald" | "indigo" | "neutral";
export type ResolvedPalette = "rose" | "emerald" | "indigo" | "neutral";

const STORAGE_KEY = "techforge-palette";
const PALETTE_EVENT = "tf-palette-change";

export function resolveRoutePalette(pathname: string | null): ResolvedPalette {
  if (!pathname) return "rose";
  if (pathname.startsWith("/admin/dashboard")) return "indigo";
  if (pathname.startsWith("/admin/operations")) return "emerald";
  if (pathname.startsWith("/admin/profile")) return "indigo";
  if (pathname.startsWith("/verify-document") || pathname.startsWith("/track-order")) {
    return "emerald";
  }
  return "rose";
}

function applyPalette(choice: PaletteKey, pathname: string | null) {
  if (typeof document === "undefined") return;
  // Khóa cứng màu thương hiệu Rose ngoài khu vực /admin/* để không rò màu Admin/Staff sang Trang chủ
  if (!pathname || !pathname.startsWith("/admin")) {
    document.documentElement.dataset.themeMode = "rose";
    return;
  }
  const resolved = choice === "auto" ? resolveRoutePalette(pathname) : choice;
  document.documentElement.dataset.themeMode = resolved;
}

export function getSavedPalette(): PaletteKey {
  if (typeof window === "undefined") return "auto";
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === "rose" || raw === "emerald" || raw === "indigo" || raw === "neutral") {
    return raw;
  }
  return "auto";
}

export function setSavedPalette(next: PaletteKey, pathname?: string | null) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, next);
  applyPalette(next, pathname ?? window.location.pathname);
  window.dispatchEvent(new CustomEvent(PALETTE_EVENT, { detail: next }));
}

export function usePalettePreference(): [PaletteKey, (next: PaletteKey) => void] {
  const pathname = usePathname();
  const [palette, setPaletteState] = useState<PaletteKey>("auto");

  useEffect(() => {
    const sync = () => setPaletteState(getSavedPalette());
    const t = setTimeout(sync, 0);
    const onCustom = (e: Event) => {
      const next = (e as CustomEvent<PaletteKey>).detail;
      if (next) setPaletteState(next);
    };
    window.addEventListener(PALETTE_EVENT, onCustom);
    return () => {
      clearTimeout(t);
      window.removeEventListener(PALETTE_EVENT, onCustom);
    };
  }, []);

  const update = (next: PaletteKey) => {
    setPaletteState(next);
    setSavedPalette(next, pathname);
  };

  return [palette, update];
}

function RoutePaletteSyncInner() {
  const pathname = usePathname();

  useEffect(() => {
    applyPalette(getSavedPalette(), pathname);
    const onCustom = (e: Event) => {
      const next = (e as CustomEvent<PaletteKey>).detail ?? getSavedPalette();
      applyPalette(next, pathname);
    };
    window.addEventListener(PALETTE_EVENT, onCustom);
    return () => window.removeEventListener(PALETTE_EVENT, onCustom);
  }, [pathname]);

  return null;
}

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      storageKey="techforge-theme"
      disableTransitionOnChange={false}
    >
      <Suspense fallback={null}>
        <RoutePaletteSyncInner />
      </Suspense>
      {children}
    </NextThemesProvider>
  );
}

/**
 * Đổi giao diện Light / Dark kèm hiệu ứng lan tròn (View Transitions API)
 * xuất phát đúng từ tọa độ nút gạt. Tự fallback mượt trên trình duyệt không hỗ trợ.
 */
export function toggleThemeWithRipple(
  originEl: HTMLElement | null,
  currentTheme: string | undefined,
  setTheme: (next: string) => void,
) {
  const next = currentTheme === "dark" ? "light" : "dark";

  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void> };
  };

  if (
    typeof window === "undefined" ||
    typeof doc.startViewTransition !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    setTheme(next);
    return;
  }

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  if (originEl) {
    const rect = originEl.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  }

  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );

  const transition = doc.startViewTransition(() => {
    setTheme(next);
  });

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${maxRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 460,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    .catch(() => {
      // Fallback already applied
    });
}
