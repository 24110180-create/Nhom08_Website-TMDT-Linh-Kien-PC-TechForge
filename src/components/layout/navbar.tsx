"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUp,
  BarChart3,
  Box,
  ChevronDown,
  Cpu,
  Fan,
  HardDrive,
  Keyboard,
  LayoutGrid,
  LogOut,
  MemoryStick,
  Menu,
  Monitor,
  Moon,
  Mouse,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sun,
  User,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { useTheme } from "next-themes";
import type { CategoryCode } from "@/generated/prisma/client";
import { toggleThemeWithRipple } from "@/components/providers/theme-provider";
import { ProductImage } from "@/components/shared/product-image";
import type { PublicProductDTO } from "@/lib/catalog";
import { formatVnd } from "@/lib/security";
import { CATEGORY_META } from "@/lib/specs-display";

interface NavUser {
  id: string;
  email: string;
  fullName: string;
  role: "CUSTOMER" | "STAFF" | "ADMIN";
}

const CORE_CATEGORIES: CategoryCode[] = [
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
];

const PERIPHERAL_CATEGORIES: CategoryCode[] = ["MONITOR", "KEYBOARD", "MOUSE"];

function CategoryIcon({ code, className = "h-4 w-4" }: { code: CategoryCode; className?: string }) {
  switch (code) {
    case "CPU":
      return <Cpu className={className} />;
    case "MAINBOARD":
      return <LayoutGrid className={className} />;
    case "RAM":
      return <MemoryStick className={className} />;
    case "VGA":
      return <Box className={className} />;
    case "SSD":
      return <HardDrive className={className} />;
    case "PSU":
      return <Zap className={className} />;
    case "CASE":
      return <Package className={className} />;
    case "COOLER":
      return <Fan className={className} />;
    case "MONITOR":
      return <Monitor className={className} />;
    case "KEYBOARD":
      return <Keyboard className={className} />;
    case "MOUSE":
      return <Mouse className={className} />;
  }
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const isHome = pathname === "/";
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [user, setUser] = useState<NavUser | null>(null);
  const { resolvedTheme, setTheme } = useTheme();
  const [themeMounted, setThemeMounted] = useState(false);
  const isDark = themeMounted && resolvedTheme === "dark";
  const desktopThemeBtnRef = useRef<HTMLButtonElement>(null);
  const mobileThemeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setThemeMounted(true), 0);
    return () => clearTimeout(t);
  }, []);

  // Hướng 1: Trên Trang chủ (/), ẩn nút "Danh mục" khi còn nhìn thấy Sidebar trái (Hero)
  // và tự hiện lại ngay khi cuộn qua khỏi Hero (scrollY > 460px); đồng thời hiện nút ↑ Về đầu trang.
  useEffect(() => {
    const checkScroll = () => {
      const next = window.scrollY > 460;
      setShowBackToTop((prev) => (prev === next ? prev : next));
      if (isHome) {
        setPastHero((prev) => (prev === next ? prev : next));
        if (!next) setMegaOpen(false);
      }
    };
    const t = setTimeout(checkScroll, 0);
    window.addEventListener("scroll", checkScroll, { passive: true });
    return () => {
      clearTimeout(t);
      window.removeEventListener("scroll", checkScroll);
    };
  }, [isHome]);

  function handleMegaCategoryClick(e: React.MouseEvent<HTMLAnchorElement>, code: CategoryCode) {
    setMegaOpen(false);
    if (!isHome) return;
    const target = document.getElementById(`cat-${code.toLowerCase()}`);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  const showDesktopCats = !isHome || pastHero;

  // Smart Search state
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PublicProductDTO[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const megaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) {
          if (active) setUser(null);
          return;
        }
        const json = (await res.json()) as {
          success: boolean;
          data?: { user?: NavUser };
        };
        if (active) {
          setUser(json.success ? (json.data?.user ?? null) : null);
        }
      })
      .catch(() => {
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  // Click outside để đóng search & mega menu
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
      if (megaRef.current && !megaRef.current.contains(event.target as Node)) {
        setMegaOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSearchOpen(false);
        setMegaOpen(false);
        setDrawerOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Debounced search autocomplete
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setSearching(true);
      fetch(`/api/products?q=${encodeURIComponent(trimmed)}&limit=6`, {
        signal: controller.signal,
      })
        .then(async (res) => {
          if (!res.ok) return;
          const json = (await res.json()) as {
            success: boolean;
            data?: { items?: PublicProductDTO[] };
          };
          if (json.success) {
            setSuggestions(json.data?.items ?? []);
            setSearchOpen(true);
          }
        })
        .catch(() => {
          // Bỏ qua lỗi abort
        })
        .finally(() => {
          setSearching(false);
        });
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    setDrawerOpen(false);
    router.push(trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : "/products");
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  }

  // Khóa cuộn nền khi mở Mobile Drawer
  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-900/95 text-white backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-5 lg:px-6">
        {/* Brand + Mega Menu Trigger */}
        <div className="flex shrink-0 items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E11D48] text-white shadow-sm">
              <Cpu className="h-5 w-5" />
            </span>
            <div className="hidden leading-tight sm:block">
              <span className="block text-sm font-extrabold tracking-tight text-white">
                TECHFORGE <span className="text-rose-400">PC</span>
              </span>
              <span className="block font-mono text-[9px] tracking-wider text-slate-400">
                BUILD PC &amp; HARDWARE
              </span>
            </div>
          </Link>

          {/* Desktop Mega Menu — trên / chỉ hiện sau khi cuộn qua Hero (tránh trùng Sidebar trái) */}
          {showDesktopCats && (
          <div ref={megaRef} className="relative hidden lg:block">
            <button
              type="button"
              onClick={() => setMegaOpen((v) => !v)}
              aria-expanded={megaOpen}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-all active:scale-95 ${megaOpen
                ? "border-rose-500 bg-[#E11D48] text-white"
                : "border-slate-700 bg-slate-800/90 text-slate-100 hover:border-rose-500/70"
                }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Danh mục
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${megaOpen ? "rotate-180" : ""}`} />
            </button>

            {megaOpen && (
              <div
                data-nav-mega
                className="animate-flyout absolute top-full left-0 z-50 mt-2.5 w-[720px] rounded-2xl border border-slate-200 bg-white p-5 text-[#0F172A] shadow-2xl"
              >
                <div className="grid gap-5 md:grid-cols-12">
                  {/* 8 Linh kiện cốt lõi */}
                  <div className="md:col-span-8">
                    <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#E11D48]">
                        8 Linh kiện cốt lõi (Hỗ trợ Build PC tự động)
                      </span>
                      <Link
                        href="/products"
                        onClick={() => setMegaOpen(false)}
                        className="text-[11px] font-semibold text-slate-500 hover:text-[#E11D48]"
                      >
                        Xem tất cả →
                      </Link>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {CORE_CATEGORIES.map((code) => {
                        const meta = CATEGORY_META[code];
                        return (
                          <Link
                            key={code}
                            href={isHome ? `#cat-${code.toLowerCase()}` : `/products?category=${code}`}
                            onClick={(e) => handleMegaCategoryClick(e, code)}
                            className="group flex items-start gap-2.5 rounded-xl border border-transparent p-2 transition-all hover:border-rose-200 hover:bg-rose-50/50"
                          >
                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition-colors group-hover:bg-[#E11D48] group-hover:text-white">
                              <CategoryIcon code={code} className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-[#0F172A] group-hover:text-[#E11D48]">
                                {meta.label}
                              </p>
                              <p className="line-clamp-1 text-[10px] text-[#475569]">
                                {meta.description}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3 Thiết bị ngoại vi + CTA Build PC */}
                  <div className="flex flex-col justify-between border-t border-slate-100 pt-3 md:col-span-4 md:border-t-0 md:border-l md:pt-0 md:pl-4">
                    <div>
                      <p className="mb-3 border-b border-slate-100 pb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                        3 Thiết bị ngoại vi
                      </p>
                      <div className="space-y-1.5">
                        {PERIPHERAL_CATEGORIES.map((code) => {
                          const meta = CATEGORY_META[code];
                          return (
                            <Link
                              key={code}
                              href={isHome ? `#cat-${code.toLowerCase()}` : `/products?category=${code}`}
                              onClick={(e) => handleMegaCategoryClick(e, code)}
                              className="group flex items-center gap-2.5 rounded-lg p-2 transition-colors hover:bg-slate-100"
                            >
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-700 group-hover:bg-slate-900 group-hover:text-white">
                                <CategoryIcon code={code} className="h-3.5 w-3.5" />
                              </span>
                              <span className="text-xs font-bold text-[#0F172A]">
                                {meta.label}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>

                    <Link
                      href="/build-pc"
                      onClick={() => setMegaOpen(false)}
                      className="mt-4 block rounded-xl bg-slate-900 p-3 text-white transition-all hover:bg-[#E11D48]"
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold">
                        <Wrench className="h-4 w-4 text-rose-300" />
                        Build PC Tự động
                      </div>
                      <p className="mt-1 text-[10px] text-slate-300">
                        Kiểm tra tương thích &amp; xuất PDF ký số QR
                      </p>
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
          )}
        </div>

        {/* Smart Search Bar */}
        <div ref={searchBoxRef} className="relative flex-1 max-w-lg">
          <form onSubmit={handleSearchSubmit} role="search" className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onFocus={() => {
                if (suggestions.length > 0) setSearchOpen(true);
              }}
              onChange={(e) => {
                const nextVal = e.target.value;
                setQuery(nextVal);
                if (nextVal.trim().length < 2) {
                  setSuggestions([]);
                  setSearching(false);
                  setSearchOpen(false);
                }
              }}
              placeholder="Tìm CPU, RTX 4070, DDR5, B760M..."
              aria-label="Tìm kiếm linh kiện PC"
              className="h-10 w-full rounded-xl border border-slate-700 bg-slate-800/90 pr-9 pl-9 text-xs text-white placeholder:text-slate-400 focus:border-rose-500 focus:bg-slate-800 focus:outline-none sm:text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSuggestions([]);
                  setSearchOpen(false);
                }}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          {/* Instant Search Suggestions Dropdown */}
          {searchOpen && query.trim().length >= 2 && (
            <div className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white text-[#0F172A] shadow-2xl">
              {searching ? (
                <div className="space-y-2 p-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
                  ))}
                </div>
              ) : suggestions.length === 0 ? (
                <div className="p-4 text-center text-xs text-[#475569]">
                  Không tìm thấy linh kiện khớp với &ldquo;<strong>{query}</strong>&rdquo;
                </div>
              ) : (
                <>
                  <ul className="divide-y divide-slate-100">
                    {suggestions.map((item) => {
                      const price = item.flashSale ? item.flashSale.salePrice : item.price;
                      return (
                        <li key={item.id}>
                          <Link
                            href={`/products/${item.slug}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center gap-3 p-2.5 transition-colors hover:bg-rose-50/50"
                          >
                            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-[#F8FAFC]">
                              <ProductImage
                                src={item.imageUrl}
                                alt={item.name}
                                categoryCode={item.category.code}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-bold text-[#0F172A]">
                                {item.name}
                              </p>
                              <p className="mt-0.5 font-mono text-[10px] text-[#475569]">
                                {item.brand} · {item.category.code}
                              </p>
                            </div>
                            <span className="shrink-0 font-mono text-xs font-extrabold tabular-nums text-[#E11D48]">
                              {formatVnd(price)}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                  <Link
                    href={`/products?q=${encodeURIComponent(query.trim())}`}
                    onClick={() => setSearchOpen(false)}
                    className="block border-t border-slate-100 bg-[#F8FAFC] px-3 py-2 text-center text-xs font-bold text-[#E11D48] hover:bg-rose-50"
                  >
                    Xem tất cả kết quả cho &ldquo;{query.trim()}&rdquo; →
                  </Link>
                </>
              )}
            </div>
          )}
        </div>

        {/* Desktop Nav + Actions */}
        <div className="hidden shrink-0 items-center gap-1.5 md:flex">
          <nav aria-label="Điều hướng chính" className="flex items-center gap-0.5">
            <Link
              href="/build-pc"
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold transition-all ${pathname.startsWith("/build-pc")
                ? "bg-[#E11D48] text-white"
                : "text-slate-200 hover:bg-white/10"
                }`}
            >
              <Wrench className="h-3.5 w-3.5 text-rose-400" />
              Build PC
            </Link>
            <Link
              href="/verify-document"
              className={`hidden items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-all xl:inline-flex ${pathname.startsWith("/verify-document")
                ? "bg-white/15 text-white"
                : "text-slate-300 hover:bg-white/10"
                }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Xác thực PDF
            </Link>
            <Link
              href="/cart"
              title="Giỏ hàng"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-all ${pathname.startsWith("/cart")
                ? "border-rose-500 bg-rose-500/20 text-white"
                : "border-slate-700 bg-slate-800/80 text-slate-200 hover:border-rose-500/60"
                }`}
            >
              <ShoppingCart className="h-4 w-4" />
            </Link>
          </nav>

          <button
            ref={desktopThemeBtnRef}
            type="button"
            onClick={() =>
              toggleThemeWithRipple(
                desktopThemeBtnRef.current,
                isDark ? "dark" : "light",
                setTheme,
              )
            }
            title={isDark ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối (Dark Glass)"}
            aria-label="Đổi giao diện Sáng / Tối"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-amber-300 transition-all hover:border-slate-500 hover:bg-slate-700 active:scale-95"
          >
            {isDark ? <Moon className="h-3.5 w-3.5 text-sky-300" /> : <Sun className="h-3.5 w-3.5" />}
          </button>

          {user ? (
            <div className="ml-1 flex items-center gap-1.5 border-l border-slate-700 pl-2">
              {user.role === "ADMIN" && (
                <Link
                  href="/admin/dashboard"
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-bold text-rose-200 hover:bg-rose-500/25"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  BI
                </Link>
              )}
              {(user.role === "STAFF" || user.role === "ADMIN") && (
                <Link
                  href="/admin/operations"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-slate-700"
                >
                  <Package className="h-3.5 w-3.5" />
                  Kho
                </Link>
              )}
              <Link
                href={user.role === "STAFF" || user.role === "ADMIN" ? "/admin/profile" : "/account"}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                <User className="h-3.5 w-3.5 text-rose-300" />
                <span className="max-w-[90px] truncate">{user.fullName}</span>
                <span className="hidden rounded bg-rose-600/80 px-1 py-0.5 font-mono text-[9px] lg:inline">
                  {user.role}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Đăng xuất"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:border-rose-500/50 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-3.5 py-2 text-xs font-bold text-white transition-all hover:bg-[#BE123C] active:scale-95"
            >
              <User className="h-3.5 w-3.5" />
              Đăng nhập
            </Link>
          )}
        </div>

        {/* Mobile Actions: Theme + Giỏ hàng + Tài khoản + Menu Drawer */}
        <div className="flex shrink-0 items-center gap-1.5 md:hidden">
          <button
            ref={mobileThemeBtnRef}
            type="button"
            onClick={() =>
              toggleThemeWithRipple(
                mobileThemeBtnRef.current,
                isDark ? "dark" : "light",
                setTheme,
              )
            }
            aria-label="Đổi giao diện Sáng / Tối"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-amber-300 active:scale-95"
          >
            {isDark ? <Moon className="h-4 w-4 text-sky-300" /> : <Sun className="h-4 w-4" />}
          </button>
          <Link
            href="/cart"
            aria-label="Giỏ hàng"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-100 active:scale-95"
          >
            <ShoppingCart className="h-4 w-4 text-rose-400" />
          </Link>
          <Link
            href={
              user
                ? user.role === "STAFF" || user.role === "ADMIN"
                  ? "/admin/profile"
                  : "/account"
                : "/login"
            }
            aria-label={user ? "Tài khoản" : "Đăng nhập"}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-100 active:scale-95"
          >
            <User className="h-4 w-4 text-emerald-400" />
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E11D48] text-white active:scale-95"
            aria-label="Mở menu danh mục"
            aria-expanded={drawerOpen}
          >
            {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Quick Navigation & Categories Strip */}
      <nav
        aria-label="Danh mục nhanh trên di động"
        className="flex gap-1.5 overflow-x-auto border-t border-slate-800/80 bg-slate-950/90 px-3 py-2 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden"
      >
        <Link
          href="/build-pc"
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E11D48] px-3 py-1 text-[11px] font-bold text-white"
        >
          <Wrench className="h-3 w-3" />
          Build PC
        </Link>
        {[...CORE_CATEGORIES, ...PERIPHERAL_CATEGORIES].map((code) => (
          <Link
            key={code}
            href={`/products?category=${code}`}
            className="shrink-0 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 active:bg-slate-700"
          >
            {CATEGORY_META[code].shortLabel}
          </Link>
        ))}
        <Link
          href="/verify-document"
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-700/70 bg-emerald-950/70 px-2.5 py-1 text-[11px] font-semibold text-emerald-300"
        >
          <ShieldCheck className="h-3 w-3" />
          Xác thực PDF
        </Link>
      </nav>
    </header>

      {/* Mobile Slide-Over Drawer — ĐẶT NGOÀI <header> để không bị kẹt containing block backdrop-blur */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[70] flex md:hidden" role="dialog" aria-modal="true" aria-label="Menu di động">
          <button
            type="button"
            aria-label="Đóng menu"
            onClick={() => setDrawerOpen(false)}
            className="flex-1 bg-slate-950/70"
          />
          <aside className="flex h-[100dvh] w-80 max-w-[85vw] flex-col overflow-y-auto border-l border-slate-700 bg-slate-900 p-4 text-white shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Cpu className="h-4 w-4 text-rose-400" />
                TECHFORGE PC
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Đóng menu"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1">
              <Link
                href="/products"
                onClick={() => setDrawerOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-bold text-white hover:bg-white/10"
              >
                Tất cả Linh kiện PC
              </Link>
              <Link
                href="/build-pc"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2 rounded-lg bg-[#E11D48] px-3 py-2 text-sm font-bold text-white"
              >
                <Wrench className="h-4 w-4" />
                Build PC Tự động
              </Link>
              <Link
                href="/cart"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-white/10"
              >
                <ShoppingCart className="h-4 w-4 text-rose-400" />
                Giỏ hàng
              </Link>
              <Link
                href="/checkout"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-sm font-bold text-rose-200 hover:bg-rose-500/25"
              >
                <Zap className="h-4 w-4 text-rose-300" />
                Thanh toán ngay
              </Link>
              <Link
                href="/verify-document"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-white/10"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Xác thực chứng từ PDF
              </Link>
            </div>

            <div className="mt-4 border-t border-slate-800 pt-3">
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-rose-400">
                8 Linh kiện cốt lõi
              </p>
              <div className="mt-1.5 grid grid-cols-2 gap-1">
                {CORE_CATEGORIES.map((code) => (
                  <Link
                    key={code}
                    href={`/products?category=${code}`}
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center gap-1.5 rounded-lg bg-slate-800/70 px-2.5 py-2 text-xs text-slate-200 hover:bg-slate-700"
                  >
                    <CategoryIcon code={code} className="h-3.5 w-3.5 text-rose-300" />
                    {CATEGORY_META[code].shortLabel}
                  </Link>
                ))}
              </div>
              <p className="mt-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                3 Thiết bị ngoại vi
              </p>
              <div className="mt-1.5 grid grid-cols-3 gap-1">
                {PERIPHERAL_CATEGORIES.map((code) => (
                  <Link
                    key={code}
                    href={`/products?category=${code}`}
                    onClick={() => setDrawerOpen(false)}
                    className="flex flex-col items-center gap-1 rounded-lg bg-slate-800/70 px-2 py-2 text-[11px] text-slate-200 hover:bg-slate-700"
                  >
                    <CategoryIcon code={code} className="h-3.5 w-3.5 text-slate-300" />
                    {CATEGORY_META[code].shortLabel}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-auto border-t border-slate-800 pt-4">
              {user ? (
                <div className="space-y-2">
                  <Link
                    href={user.role === "STAFF" || user.role === "ADMIN" ? "/admin/profile" : "/account"}
                    onClick={() => setDrawerOpen(false)}
                    className="block rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-white"
                  >
                    {user.fullName} ({user.role})
                  </Link>
                  {(user.role === "STAFF" || user.role === "ADMIN") && (
                    <Link
                      href="/admin/operations"
                      onClick={() => setDrawerOpen(false)}
                      className="block rounded-lg bg-slate-800 px-3 py-2 text-sm text-emerald-300"
                    >
                      Vận hành kho &amp; đơn
                    </Link>
                  )}
                  {user.role === "ADMIN" && (
                    <Link
                      href="/admin/dashboard"
                      onClick={() => setDrawerOpen(false)}
                      className="block rounded-lg bg-rose-600/20 px-3 py-2 text-sm font-semibold text-rose-300"
                    >
                      Admin BI Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      void handleLogout();
                    }}
                    className="w-full rounded-lg border border-slate-700 px-3 py-2 text-left text-sm text-slate-300"
                  >
                    Đăng xuất
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setDrawerOpen(false)}
                  className="block rounded-lg bg-[#E11D48] px-4 py-2.5 text-center text-sm font-bold text-white"
                >
                  Đăng nhập / Đăng ký
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Compact Floating Back-to-Top Button */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          title="Về đầu trang"
          aria-label="Về đầu trang"
          className="fixed right-5 bottom-5 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white/95 text-[#0F172A] shadow-lg transition-all hover:-translate-y-0.5 hover:border-[#E11D48] hover:text-[#E11D48] active:scale-95"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}
    </>
  );
}
