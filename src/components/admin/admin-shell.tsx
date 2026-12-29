"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import * as Switch from "@radix-ui/react-switch";
import * as Tooltip from "@radix-ui/react-tooltip";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Boxes,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Cpu,
  Database,
  ExternalLink,
  FileCheck2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Search,
  Sun,
  Tag,
  Users,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { CommandPalette } from "@/components/admin/command-palette";
import { toggleThemeWithRipple } from "@/components/providers/theme-provider";

interface AdminUserInfo {
  id: string;
  email: string;
  fullName: string;
  role: "STAFF" | "ADMIN";
}

interface NavCounts {
  pendingOrders: number;
  lowStockCount: number;
  outOfStock: number;
  lockedUsers: number;
}

interface NavItem {
  id: string;
  label: string;
  href: string;
  match: (pathname: string, tab: string | null) => boolean;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  count?: number;
  countTone?: "rose" | "amber";
  dotColor?: string;
}

function getBreadcrumb(pathname: string, tab: string | null): string {
  if (pathname === "/admin/profile") return "Hồ sơ cá nhân";
  if (pathname === "/admin/dashboard") {
    if (tab === "users") return "Quản trị / Tài khoản & Phân quyền";
    if (tab === "marketing") return "Quản trị / UTM, Voucher & Email Cron";
    if (tab === "summary") return "Quản trị / Data Summary (19 bảng)";
    return "Chiến lược / Executive BI Dashboard";
  }
  if (pathname === "/admin/operations") {
    if (tab === "products") return "Vận hành / Linh kiện & Specs";
    if (tab === "orders") return "Vận hành / Quản lý & Duyệt Đơn hàng";
    if (tab === "verify") return "Vận hành / Tra cứu Chứng từ PDF";
    if (tab === "promotions") return "Tham khảo / Khuyến mãi & Voucher (Chỉ xem)";
    return "Vận hành / Tổng quan việc cần làm";
  }
  return "Quản trị TechForge PC";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TF";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AdminShell({
  user,
  children,
}: {
  user: AdminUserInfo;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = searchParams.get("tab");

  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const isDark = mounted && resolvedTheme === "dark";

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [treeOpen, setTreeOpen] = useState(true);
  const [counts, setCounts] = useState<NavCounts>({
    pendingOrders: 0,
    lowStockCount: 0,
    outOfStock: 0,
    lockedUsers: 0,
  });

  const themeBtnRef = useRef<HTMLButtonElement | null>(null);
  const topThemeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(t);
  }, []);

  // Phím tắt Ctrl+K / Cmd+K mở Command Palette
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Lấy badge số lượng thật từ DB (chỉ fetch theo quyền)
  useEffect(() => {
    let active = true;
    const t = setTimeout(async () => {
      try {
        const invRes = await fetch("/api/admin/operations/inventory", {
          credentials: "include",
          cache: "no-store",
        });
        let pendingOrders = 0;
        let lowStockCount = 0;
        let outOfStock = 0;
        if (invRes.ok) {
          const j = (await invRes.json()) as {
            data?: {
              summary?: { pendingOrders?: number; lowStockCount?: number; outOfStock?: number };
            };
          };
          pendingOrders = j.data?.summary?.pendingOrders ?? 0;
          lowStockCount = j.data?.summary?.lowStockCount ?? 0;
          outOfStock = j.data?.summary?.outOfStock ?? 0;
        }

        let lockedUsers = 0;
        if (user.role === "ADMIN") {
          const usrRes = await fetch("/api/admin/users?page=1&pageSize=1", {
            credentials: "include",
            cache: "no-store",
          });
          if (usrRes.ok) {
            const uj = (await usrRes.json()) as { data?: { kpi?: { locked?: number } } };
            lockedUsers = uj.data?.kpi?.locked ?? 0;
          }
        }

        if (active) {
          setCounts({ pendingOrders, lowStockCount, outOfStock, lockedUsers });
        }
      } catch {
        // Silent fail — sidebar badges are non-blocking
      }
    }, 0);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [pathname, activeTab, user.role]);

  const breadcrumb = getBreadcrumb(pathname, activeTab);
  const isAdmin = user.role === "ADMIN";

  const mainItems: NavItem[] = isAdmin
    ? [
        {
          id: "bi",
          label: "BI Dashboard",
          href: "/admin/dashboard",
          match: (p, t) => p === "/admin/dashboard" && (!t || t === "bi"),
          icon: BarChart3,
        },
        {
          id: "users",
          label: "Tài khoản & Role",
          href: "/admin/dashboard?tab=users",
          match: (p, t) => p === "/admin/dashboard" && t === "users",
          icon: Users,
          count: counts.lockedUsers > 0 ? counts.lockedUsers : undefined,
          countTone: "rose",
        },
        {
          id: "marketing",
          label: "UTM / Voucher / Cron",
          href: "/admin/dashboard?tab=marketing",
          match: (p, t) => p === "/admin/dashboard" && t === "marketing",
          icon: Megaphone,
        },
        {
          id: "summary",
          label: "Data Summary",
          href: "/admin/dashboard?tab=summary",
          match: (p, t) => p === "/admin/dashboard" && t === "summary",
          icon: Database,
        },
      ]
    : [
        {
          id: "ops-overview",
          label: "Việc cần làm",
          href: "/admin/operations?tab=overview",
          match: (p, t) =>
            p === "/admin/operations" && (!t || t === "overview" || t === "inventory"),
          icon: LayoutDashboard,
        },
        {
          id: "ops-products",
          label: "Linh kiện & Specs",
          href: "/admin/operations?tab=products",
          match: (p, t) => p === "/admin/operations" && t === "products",
          icon: Boxes,
          count: counts.lowStockCount > 0 ? counts.lowStockCount : undefined,
          countTone: "amber",
        },
        {
          id: "ops-orders",
          label: "Duyệt Đơn hàng",
          href: "/admin/operations?tab=orders",
          match: (p, t) => p === "/admin/operations" && t === "orders",
          icon: ClipboardList,
          count: counts.pendingOrders > 0 ? counts.pendingOrders : undefined,
          countTone: "rose",
        },
        {
          id: "ops-verify",
          label: "Chứng từ PDF",
          href: "/admin/operations?tab=verify",
          match: (p, t) => p === "/admin/operations" && t === "verify",
          icon: FileCheck2,
        },
      ];

  const treeLabel = isAdmin ? "Giám sát Vận hành" : "Lối tắt vận hành";
  const treeItems: NavItem[] = isAdmin
    ? [
        {
          id: "tree-overview",
          label: "Việc cần làm",
          href: "/admin/operations?tab=overview",
          match: (p, t) =>
            p === "/admin/operations" && (!t || t === "overview" || t === "inventory"),
          icon: LayoutDashboard,
          dotColor: "bg-sky-400",
        },
        {
          id: "tree-products",
          label: "Linh kiện & Specs",
          href: "/admin/operations?tab=products",
          match: (p, t) => p === "/admin/operations" && t === "products",
          icon: Boxes,
          count: counts.lowStockCount > 0 ? counts.lowStockCount : undefined,
          countTone: "amber",
          dotColor: "bg-amber-400",
        },
        {
          id: "tree-orders",
          label: "Duyệt Đơn hàng",
          href: "/admin/operations?tab=orders",
          match: (p, t) => p === "/admin/operations" && t === "orders",
          icon: ClipboardList,
          count: counts.pendingOrders > 0 ? counts.pendingOrders : undefined,
          countTone: "rose",
          dotColor: "bg-[#E11D48]",
        },
        {
          id: "tree-verify",
          label: "Chứng từ PDF",
          href: "/admin/operations?tab=verify",
          match: (p, t) => p === "/admin/operations" && t === "verify",
          icon: FileCheck2,
          dotColor: "bg-emerald-400",
        },
      ]
    : [
        {
          id: "quick-pending",
          label: "Đơn chờ duyệt",
          href: "/admin/operations?tab=orders",
          match: () => false,
          icon: ClipboardList,
          count: counts.pendingOrders,
          countTone: "rose",
          dotColor: "bg-[#E11D48]",
        },
        {
          id: "quick-low",
          label: "Sắp hết kho (≤10)",
          href: "/admin/operations?tab=products",
          match: () => false,
          icon: Boxes,
          count: counts.lowStockCount,
          countTone: "amber",
          dotColor: "bg-amber-400",
        },
        {
          id: "quick-promo",
          label: "Khuyến mãi & Voucher",
          href: "/admin/operations?tab=promotions",
          match: (p, t) => p === "/admin/operations" && t === "promotions",
          icon: Tag,
          badge: "Chỉ xem",
          dotColor: "bg-violet-400",
        },
      ];

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
      toast.success("Đã đăng xuất.");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Không thể đăng xuất lúc này.");
    }
  }

  function handleToggleTheme(el: HTMLElement | null) {
    toggleThemeWithRipple(el, isDark ? "dark" : "light", setTheme);
  }

  function renderNavItem(item: NavItem, showText: boolean, isMobile: boolean) {
    const Icon = item.icon;
    const active = item.match(pathname, activeTab);
    const pillTone = isDark
      ? "bg-white/14 ring-1 ring-white/15 shadow-sm"
      : "bg-slate-900 text-white shadow-sm";
    const textCls = active
      ? "text-white"
      : isDark
        ? "text-slate-300 hover:bg-white/8 hover:text-white"
        : "text-slate-600 hover:bg-slate-900/6 hover:text-[#0F172A]";

    const linkContent = (
      <Link
        href={item.href}
        onClick={() => isMobile && setMobileOpen(false)}
        className={`relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[12.5px] font-medium transition-colors ${
          !showText ? "justify-center" : "justify-between"
        } ${textCls}`}
      >
        {active && (
          <motion.span
            layoutId={isMobile ? "glassActiveMobile" : "glassActiveDesktop"}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className={`absolute inset-0 rounded-xl ${pillTone}`}
          />
        )}
        <span className="relative z-10 flex min-w-0 items-center gap-2.5">
          <span className="relative shrink-0">
            <Icon className="h-[17px] w-[17px]" />
            {!showText && item.count !== undefined && item.count > 0 && (
              <span
                className={`absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-extrabold text-white tabular-nums ${
                  item.countTone === "amber" ? "bg-amber-500" : "bg-[#E11D48]"
                }`}
              >
                {item.count > 99 ? "99+" : item.count}
              </span>
            )}
          </span>
          {showText && <span className="truncate">{item.label}</span>}
        </span>

        {showText && (
          <span className="relative z-10 flex shrink-0 items-center gap-1">
            {item.badge && (
              <span
                className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-semibold ${
                  active
                    ? "bg-white/20 text-white"
                    : isDark
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-amber-100 text-amber-800"
                }`}
              >
                {item.badge}
              </span>
            )}
            {item.count !== undefined && item.count > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                  item.countTone === "amber"
                    ? active
                      ? "bg-amber-400 text-slate-950"
                      : isDark
                        ? "bg-amber-500/20 text-amber-300"
                        : "bg-amber-100 text-amber-800"
                    : active
                      ? "bg-[#E11D48] text-white"
                      : isDark
                        ? "bg-rose-500/25 text-rose-200"
                        : "bg-rose-100 text-[#E11D48]"
                }`}
              >
                {item.count}
              </span>
            )}
          </span>
        )}
      </Link>
    );

    if (!showText && !isMobile) {
      return (
        <li key={item.id}>
          <Tooltip.Root>
            <Tooltip.Trigger asChild>{linkContent}</Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                side="right"
                sideOffset={14}
                className={`no-print z-[70] flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold shadow-xl ${
                  isDark
                    ? "border border-white/15 bg-white text-[#0F172A]"
                    : "border border-slate-800 bg-[#0F172A] text-white"
                }`}
              >
                <span>{item.label}</span>
                {item.count !== undefined && item.count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums ${
                      item.countTone === "amber" ? "bg-amber-500" : "bg-[#E11D48]"
                    }`}
                  >
                    {item.count}
                  </span>
                )}
                <Tooltip.Arrow className={isDark ? "fill-white" : "fill-[#0F172A]"} />
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        </li>
      );
    }

    return <li key={item.id}>{linkContent}</li>;
  }

  function renderSidebarContent(isMobile = false) {
    const showText = isMobile || !collapsed;
    const dividerCls = isDark ? "border-white/10" : "border-slate-900/10";
    const sectionLabelCls = isDark ? "text-slate-400/80" : "text-slate-500";

    return (
      <div className="flex h-full flex-col p-2.5">
        {/* Brand Header */}
        <div
          className={`flex h-12 shrink-0 items-center ${
            showText ? "justify-between px-1.5" : "justify-center"
          }`}
        >
          <Link
            href={isAdmin ? "/admin/dashboard" : "/admin/operations"}
            onClick={() => isMobile && setMobileOpen(false)}
            className="flex min-w-0 items-center gap-2.5"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#E11D48] to-orange-500 text-white shadow-lg shadow-rose-500/25">
              <Cpu className="h-[18px] w-[18px]" />
            </span>
            {showText && (
              <div className="min-w-0 leading-tight">
                <p
                  className={`truncate text-sm font-extrabold tracking-tight ${
                    isDark ? "text-white" : "text-[#0F172A]"
                  }`}
                >
                  TechForge <span className="text-[#E11D48]">OPS</span>
                </p>
                <p
                  className={`truncate text-[10.5px] font-medium ${
                    isDark ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  {isAdmin ? "Executive workspace" : "Staff workspace"}
                </p>
              </div>
            )}
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Đóng menu"
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                isDark ? "text-slate-300 hover:bg-white/10" : "text-slate-600 hover:bg-slate-200"
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Inline Search Pages + Ctrl+K (giống video!) */}
        <div className="mt-2.5">
          {showText ? (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setPaletteOpen(true);
              }}
              className={`flex h-9 w-full items-center justify-between gap-2 rounded-xl px-2.5 text-xs font-medium transition-colors ${
                isDark
                  ? "bg-white/8 text-slate-300 ring-1 ring-white/10 hover:bg-white/12"
                  : "bg-slate-900/5 text-slate-600 ring-1 ring-slate-900/10 hover:bg-slate-900/8"
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0 opacity-75" />
                <span>Search pages...</span>
              </span>
              <kbd
                className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9.5px] font-bold ${
                  isDark ? "bg-white/10 text-slate-300" : "bg-white text-slate-600 shadow-2xs"
                }`}
              >
                Ctrl K
              </kbd>
            </button>
          ) : (
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  aria-label="Tìm nhanh Ctrl+K"
                  className={`mx-auto flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                    isDark
                      ? "bg-white/8 text-slate-300 hover:bg-white/14 hover:text-white"
                      : "bg-slate-900/5 text-slate-600 hover:bg-slate-900/10 hover:text-[#0F172A]"
                  }`}
                >
                  <Search className="h-4 w-4" />
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content
                  side="right"
                  sideOffset={14}
                  className={`z-[70] rounded-xl px-3 py-1.5 text-xs font-semibold shadow-xl ${
                    isDark ? "bg-white text-[#0F172A]" : "bg-[#0F172A] text-white"
                  }`}
                >
                  Search · Ctrl+K
                  <Tooltip.Arrow className={isDark ? "fill-white" : "fill-[#0F172A]"} />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="mt-4 flex-1 space-y-4 overflow-y-auto pr-0.5">
          {/* Group 1: Main */}
          <div>
            {showText && (
              <p
                className={`mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-wider ${sectionLabelCls}`}
              >
                {isAdmin ? "Main · Chiến lược" : "Main · Vận hành"}
              </p>
            )}
            <ul className="space-y-1">
              {mainItems.map((it) => renderNavItem(it, showText, isMobile))}
            </ul>
          </div>

          {/* Group 2: Collapsible Tree with Vertical Hairline Guide (giống mục Projects!) */}
          <div className={`border-t pt-3 ${dividerCls}`}>
            {showText ? (
              <>
                <button
                  type="button"
                  onClick={() => setTreeOpen((v) => !v)}
                  className={`mb-1 flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                    isDark
                      ? "text-slate-300 hover:bg-white/6"
                      : "text-slate-600 hover:bg-slate-900/5"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <FolderKanban className="h-3.5 w-3.5 opacity-80" />
                    {treeLabel}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      treeOpen ? "rotate-0" : "-rotate-90"
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {treeOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <ul
                        className={`ml-4 space-y-0.5 border-l pl-3 ${
                          isDark ? "border-white/15" : "border-slate-300"
                        }`}
                      >
                        {treeItems.map((sub) => {
                          const active = sub.match(pathname, activeTab);
                          return (
                            <li key={sub.id}>
                              <Link
                                href={sub.href}
                                onClick={() => isMobile && setMobileOpen(false)}
                                className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[12px] font-medium transition-colors ${
                                  active
                                    ? isDark
                                      ? "bg-white/12 text-white"
                                      : "bg-slate-900/8 text-[#0F172A] font-semibold"
                                    : isDark
                                      ? "text-slate-300 hover:bg-white/6 hover:text-white"
                                      : "text-slate-600 hover:bg-slate-900/5 hover:text-[#0F172A]"
                                }`}
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <span
                                    className={`h-2 w-2 shrink-0 rounded-full ${
                                      sub.dotColor ?? "bg-slate-400"
                                    }`}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </span>
                                {sub.count !== undefined && sub.count > 0 && (
                                  <span
                                    className={`shrink-0 text-[10.5px] font-bold tabular-nums ${
                                      isDark ? "text-slate-300" : "text-slate-700"
                                    }`}
                                  >
                                    {sub.count}
                                  </span>
                                )}
                                {sub.badge && (
                                  <span
                                    className={`shrink-0 rounded px-1 py-0.5 text-[9px] font-semibold ${
                                      isDark
                                        ? "bg-amber-500/20 text-amber-300"
                                        : "bg-amber-100 text-amber-800"
                                    }`}
                                  >
                                    {sub.badge}
                                  </span>
                                )}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            ) : (
              <ul className="space-y-1">
                {treeItems
                  .filter((it) => isAdmin || it.id === "quick-promo")
                  .map((it) => renderNavItem(it, false, false))}
              </ul>
            )}
          </div>
        </nav>

        {/* Bottom Controls: Theme Toggle + User Profile Card */}
        <div className={`mt-3 space-y-2 border-t pt-2.5 ${dividerCls}`}>
          {/* Dark Glass / Light Glass Switch */}
          {showText ? (
            <div
              className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium ${
                isDark ? "bg-white/6 text-slate-200" : "bg-slate-900/5 text-slate-700"
              }`}
            >
              <span className="flex items-center gap-2">
                {isDark ? (
                  <Moon className="h-3.5 w-3.5 text-sky-300" />
                ) : (
                  <Sun className="h-3.5 w-3.5 text-amber-500" />
                )}
                <span>{isDark ? "Dark Glass" : "Light Glass"}</span>
              </span>
              <Switch.Root
                ref={themeBtnRef}
                checked={isDark}
                onCheckedChange={() => handleToggleTheme(themeBtnRef.current)}
                aria-label="Chuyển giao diện Dark / Light toàn dự án"
                className={`relative h-5 w-9 cursor-pointer rounded-full transition-colors ${
                  isDark ? "bg-[#E11D48]" : "bg-slate-300"
                }`}
              >
                <Switch.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-white shadow-xs transition-transform data-[state=checked]:translate-x-[18px]" />
              </Switch.Root>
            </div>
          ) : (
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button
                  ref={themeBtnRef}
                  type="button"
                  onClick={() => handleToggleTheme(themeBtnRef.current)}
                  aria-label="Chuyển giao diện Dark / Light"
                  className={`mx-auto flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                    isDark
                      ? "bg-white/8 text-sky-300 hover:bg-white/15"
                      : "bg-slate-900/5 text-amber-500 hover:bg-slate-900/10"
                  }`}
                >
                  {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content
                  side="right"
                  sideOffset={14}
                  className={`z-[70] rounded-xl px-3 py-1.5 text-xs font-semibold shadow-xl ${
                    isDark ? "bg-white text-[#0F172A]" : "bg-[#0F172A] text-white"
                  }`}
                >
                  {isDark ? "Chuyển Light Glass" : "Chuyển Dark Glass"}
                  <Tooltip.Arrow className={isDark ? "fill-white" : "fill-[#0F172A]"} />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          )}

          {/* Bottom User Card (giống Alex Morgan trong video!) */}
          {showText ? (
            <div
              className={`flex items-center justify-between gap-2 rounded-xl p-2 ${
                isDark
                  ? "bg-white/6 ring-1 ring-white/10"
                  : "bg-white/75 ring-1 ring-slate-200/80"
              }`}
            >
              <Link
                href="/admin/profile"
                onClick={() => isMobile && setMobileOpen(false)}
                className="flex min-w-0 flex-1 items-center gap-2.5"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#E11D48] to-slate-800 text-[11px] font-extrabold text-white">
                  {getInitials(user.fullName)}
                </span>
                <div className="min-w-0 leading-tight">
                  <p
                    className={`truncate text-xs font-bold ${
                      isDark ? "text-white" : "text-[#0F172A]"
                    }`}
                  >
                    {user.fullName}
                  </p>
                  <p
                    className={`truncate text-[10px] ${
                      isDark ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    {user.email}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                title="Đăng xuất"
                aria-label="Đăng xuất"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  isDark
                    ? "text-rose-300 hover:bg-rose-500/20"
                    : "text-rose-600 hover:bg-rose-50"
                }`}
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1.5">
              <Tooltip.Root>
                <Tooltip.Trigger asChild>
                  <Link
                    href="/admin/profile"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#E11D48] to-slate-800 text-[11px] font-extrabold text-white shadow-sm"
                  >
                    {getInitials(user.fullName)}
                  </Link>
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Content
                    side="right"
                    sideOffset={14}
                    className={`z-[70] rounded-xl px-3 py-1.5 text-xs font-semibold shadow-xl ${
                      isDark ? "bg-white text-[#0F172A]" : "bg-[#0F172A] text-white"
                    }`}
                  >
                    {user.fullName} ({user.role})
                    <Tooltip.Arrow className={isDark ? "fill-white" : "fill-[#0F172A]"} />
                  </Tooltip.Content>
                </Tooltip.Portal>
              </Tooltip.Root>
            </div>
          )}
        </div>
      </div>
    );
  }

  const sidebarGlassClass = isDark ? "glass-sidebar-dark" : "glass-sidebar-light";
  const topbarGlassClass = isDark ? "glass-topbar-dark" : "glass-topbar-light";

  return (
    <Tooltip.Provider delayDuration={120}>
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
        {/* Floating Rounded Glass Sidebar (Desktop) */}
        <aside
          className={`no-print fixed top-3 bottom-3 left-3 z-30 hidden rounded-2xl transition-all duration-200 lg:block ${sidebarGlassClass} ${
            collapsed ? "w-[68px]" : "w-[260px]"
          }`}
        >
          {/* Edge Collapse Chevron Pill (giống video Glassy V5!) */}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
            aria-label={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
            className={`absolute top-7 -right-3 z-40 flex h-6 w-6 items-center justify-center rounded-full border shadow-md transition-transform hover:scale-110 ${
              isDark
                ? "border-white/20 bg-[#0F172A] text-slate-200 hover:text-white"
                : "border-slate-200 bg-white text-slate-700 hover:text-[#0F172A]"
            }`}
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>

          {renderSidebarContent(false)}
        </aside>

        {/* Mobile Glass Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <div className="no-print fixed inset-0 z-50 lg:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
                onClick={() => setMobileOpen(false)}
              />
              <motion.aside
                initial={{ x: "-105%" }}
                animate={{ x: 0 }}
                exit={{ x: "-105%" }}
                transition={{ type: "spring", stiffness: 360, damping: 34 }}
                className={`fixed top-2.5 bottom-2.5 left-2.5 z-50 w-[272px] rounded-2xl ${sidebarGlassClass}`}
              >
                {renderSidebarContent(true)}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main Column */}
        <div
          className={`flex min-h-screen flex-col transition-all duration-200 ${
            collapsed ? "lg:pl-[92px]" : "lg:pl-[284px]"
          }`}
        >
          {/* Floating Rounded Glass Topbar */}
          <header
            className={`no-print sticky top-3 z-20 mx-3 mt-3 flex h-14 items-center justify-between gap-3 rounded-2xl px-3.5 sm:mx-5 lg:mx-6 ${topbarGlassClass}`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Mở menu quản trị"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border lg:hidden ${
                  isDark
                    ? "border-white/15 bg-white/6 text-slate-100"
                    : "border-slate-200 bg-white text-slate-700"
                }`}
              >
                <Menu className="h-4 w-4" />
              </button>
              <p
                className={`truncate text-xs font-semibold sm:text-[13px] ${
                  isDark ? "text-slate-200" : "text-slate-600"
                }`}
              >
                {breadcrumb}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {/* Compact Ctrl+K trigger */}
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className={`hidden h-8 items-center gap-2 rounded-xl px-2.5 text-xs font-medium transition-colors sm:inline-flex ${
                  isDark
                    ? "bg-white/8 text-slate-300 ring-1 ring-white/10 hover:bg-white/14"
                    : "bg-slate-900/5 text-slate-600 ring-1 ring-slate-900/10 hover:bg-slate-900/8"
                }`}
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Tìm nhanh TFO / SKU...</span>
                <kbd
                  className={`rounded px-1 py-0.5 text-[9.5px] font-bold ${
                    isDark ? "bg-white/10 text-slate-300" : "bg-white text-slate-500"
                  }`}
                >
                  Ctrl K
                </kbd>
              </button>

              {/* Quick Theme Ripple Button */}
              <button
                ref={topThemeBtnRef}
                type="button"
                onClick={() => handleToggleTheme(topThemeBtnRef.current)}
                title={isDark ? "Chuyển sang Light Glass" : "Chuyển sang Dark Glass"}
                aria-label="Đổi giao diện Sáng / Tối"
                className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                  isDark
                    ? "bg-white/8 text-sky-300 ring-1 ring-white/10 hover:bg-white/15"
                    : "bg-slate-900/5 text-amber-500 ring-1 ring-slate-900/10 hover:bg-slate-900/10"
                }`}
              >
                {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              </button>

              <Link
                href="/"
                className={`hidden items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors sm:inline-flex ${
                  isDark
                    ? "bg-white/8 text-slate-200 ring-1 ring-white/10 hover:bg-white/15"
                    : "bg-slate-900/5 text-slate-700 ring-1 ring-slate-900/10 hover:bg-slate-900/10"
                }`}
              >
                <ExternalLink className="h-3 w-3" />
                Trang bán hàng
              </Link>

              <span
                className={`hidden rounded-lg px-2 py-1 text-[10px] font-extrabold tracking-wide md:inline ${
                  isAdmin
                    ? "bg-rose-500/15 text-[#E11D48] ring-1 ring-rose-500/30"
                    : "bg-amber-500/15 text-amber-600 ring-1 ring-amber-500/30"
                }`}
              >
                {user.role}
              </span>
            </div>
          </header>

          {/* Page Content */}
          <div className="flex-1 p-3 sm:p-5 lg:p-6">{children}</div>
        </div>

        {/* Command Palette (Ctrl+K) */}
        <CommandPalette
          open={paletteOpen}
          onOpenChange={setPaletteOpen}
          role={user.role}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
        />
      </div>
    </Tooltip.Provider>
  );
}
