"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import * as Popover from "@radix-ui/react-popover";
import * as Switch from "@radix-ui/react-switch";
import * as Tooltip from "@radix-ui/react-tooltip";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Boxes,
  Check,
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
  Palette,
  Search,
  Sun,
  Tag,
  Users,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { CommandPalette } from "@/components/admin/command-palette";
import {
  toggleThemeWithRipple,
  usePalettePreference,
  type PaletteKey,
} from "@/components/providers/theme-provider";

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

const SPRING_LAYOUT = { type: "spring" as const, stiffness: 360, damping: 32, mass: 0.9 };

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
  const [palette, setPalette] = usePalettePreference();
  const [mounted, setMounted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const isDark = mounted && resolvedTheme === "dark";

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [treeOpen, setTreeOpen] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [counts, setCounts] = useState<NavCounts>({
    pendingOrders: 0,
    lowStockCount: 0,
    outOfStock: 0,
    lockedUsers: 0,
  });

  const themeBtnRef = useRef<HTMLButtonElement | null>(null);
  const topThemeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setMounted(true);
      setIsDesktop(window.matchMedia("(min-width: 1024px)").matches);
    }, 0);
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => {
      clearTimeout(t);
      mq.removeEventListener("change", onChange);
    };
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
    const isHovered = !isMobile && hoveredId === item.id;

    // Active pill đồng bộ trực tiếp theo bảng màu nhấn (Rose / Teal / Indigo / Slate)
    const activePillCls = isDark
      ? "bg-[var(--accent-soft)] ring-1 ring-[var(--accent-ring)] shadow-[inset_3px_0_0_var(--accent),inset_0_1px_0_rgba(255,255,255,0.16),0_8px_20px_-10px_rgba(0,0,0,0.55)]"
      : "bg-[var(--accent)] ring-1 ring-black/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_20px_-10px_var(--accent-ring)]";

    const hoverPillCls = isDark
      ? "bg-white/10 ring-1 ring-white/12"
      : "bg-slate-900/7 ring-1 ring-slate-900/8";

    const textCls = active
      ? "text-white"
      : isDark
        ? "text-slate-300/95 hover:text-white"
        : "text-slate-700 hover:text-[#0F172A]";

    const linkContent = (
      <Link
        href={item.href}
        onClick={() => isMobile && setMobileOpen(false)}
        onMouseEnter={() => !isMobile && setHoveredId(item.id)}
        className={`group relative flex items-center gap-2.5 rounded-[14px] px-2.5 py-2.5 text-[12.5px] font-medium transition-colors ${
          !showText ? "justify-center" : "justify-between"
        } ${textCls}`}
      >
        {/* Sliding liquid hover pill (glides Wallet -> Schedule như video!) */}
        {isHovered && !active && (
          <motion.span
            layoutId="glassHoverDesktop"
            transition={{ type: "spring", stiffness: 520, damping: 36 }}
            className={`absolute inset-0 rounded-[14px] ${hoverPillCls}`}
          />
        )}

        {/* Active frosted glass pill */}
        {active && (
          <motion.span
            layoutId={isMobile ? "glassActiveMobile" : "glassActiveDesktop"}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className={`absolute inset-0 rounded-[14px] ${activePillCls}`}
          />
        )}

        <span className="relative z-10 flex min-w-0 items-center gap-2.5">
          <motion.span
            whileHover={{ scale: 1.12 }}
            transition={{ type: "spring", stiffness: 450, damping: 20 }}
            className="relative shrink-0"
          >
            <Icon className="h-[17px] w-[17px]" />
            {!showText && item.count !== undefined && item.count > 0 && (
              <span
                className={`absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-extrabold text-white shadow-sm tabular-nums ring-2 ${
                  isDark ? "ring-[#0F172A]" : "ring-white"
                } ${item.countTone === "amber" ? "bg-amber-500" : "bg-[#E11D48]"}`}
              >
                {item.count > 99 ? "99+" : item.count}
              </span>
            )}
          </motion.span>
          <AnimatePresence initial={false}>
            {showText && (
              <motion.span
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                transition={{ duration: 0.14 }}
                className="truncate"
              >
                {item.label}
              </motion.span>
            )}
          </AnimatePresence>
        </span>

        {showText && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative z-10 flex shrink-0 items-center gap-1"
          >
            {item.badge && (
              <span
                className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-semibold ${
                  active
                    ? "bg-white/20 text-white"
                    : isDark
                      ? "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/25"
                      : "bg-amber-100 text-amber-800 ring-1 ring-amber-300/60"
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
                        ? "bg-amber-500/22 text-amber-200 ring-1 ring-amber-400/30"
                        : "bg-amber-100 text-amber-800 ring-1 ring-amber-300/70"
                    : active
                      ? "bg-[#E11D48] text-white"
                      : isDark
                        ? "bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/35"
                        : "bg-rose-100 text-[#E11D48] ring-1 ring-rose-300/70"
                }`}
              >
                {item.count}
              </span>
            )}
          </motion.span>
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
                sideOffset={16}
                className={`no-print z-[70] flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold shadow-2xl ${
                  isDark
                    ? "border border-white/30 bg-white text-[#0F172A]"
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
    const dividerCls = isDark ? "border-white/12" : "border-slate-900/10";
    const sectionLabelCls = isDark ? "text-slate-400/90" : "text-slate-500";

    return (
      <div className="relative z-10 flex h-full flex-col p-2.5">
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
            <motion.span
              whileHover={{ rotate: 8, scale: 1.06 }}
              transition={{ type: "spring", stiffness: 400, damping: 18 }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#E11D48] via-rose-500 to-orange-500 text-white shadow-lg shadow-rose-500/35 ring-1 ring-white/30"
            >
              <Cpu className="h-[18px] w-[18px]" />
            </motion.span>
            <AnimatePresence initial={false}>
              {showText && (
                <motion.div
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.16 }}
                  className="min-w-0 leading-tight"
                >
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
                </motion.div>
              )}
            </AnimatePresence>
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
              className={`flex h-9 w-full items-center justify-between gap-2 rounded-xl px-2.5 text-xs font-medium transition-all ${
                isDark
                  ? "bg-white/8 text-slate-300 ring-1 ring-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-white/14"
                  : "bg-white/65 text-slate-600 ring-1 ring-slate-900/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] hover:bg-white/90"
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0 opacity-75" />
                <span>Search pages...</span>
              </span>
              <kbd
                className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9.5px] font-bold ${
                  isDark
                    ? "bg-white/12 text-slate-200 ring-1 ring-white/10"
                    : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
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
                  className={`mx-auto flex h-9 w-9 items-center justify-center rounded-xl transition-all hover:scale-105 ${
                    isDark
                      ? "bg-white/10 text-slate-200 ring-1 ring-white/15 hover:bg-white/16"
                      : "bg-white/70 text-slate-700 ring-1 ring-slate-900/10 hover:bg-white"
                  }`}
                >
                  <Search className="h-4 w-4" />
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content
                  side="right"
                  sideOffset={16}
                  className={`z-[70] rounded-xl px-3 py-1.5 text-xs font-semibold shadow-2xl ${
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
        <nav
          onMouseLeave={() => setHoveredId(null)}
          className="mt-4 flex-1 space-y-4 overflow-y-auto pr-0.5"
        >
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
                  className={`mb-1 flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                    isDark
                      ? "text-slate-300 hover:bg-white/8"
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
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <ul
                        className={`ml-4 space-y-0.5 border-l pl-3 ${
                          isDark ? "border-white/20" : "border-slate-400/45"
                        }`}
                      >
                        {treeItems.map((sub) => {
                          const active = sub.match(pathname, activeTab);
                          const subHovered = !isMobile && hoveredId === sub.id;
                          return (
                            <li key={sub.id}>
                              <Link
                                href={sub.href}
                                onClick={() => isMobile && setMobileOpen(false)}
                                onMouseEnter={() => !isMobile && setHoveredId(sub.id)}
                                className={`relative flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[12px] font-medium transition-colors ${
                                  active
                                    ? isDark
                                      ? "bg-white/14 text-white ring-1 ring-white/20"
                                      : "bg-slate-900/10 font-semibold text-[#0F172A] ring-1 ring-slate-900/10"
                                    : isDark
                                      ? "text-slate-300 hover:text-white"
                                      : "text-slate-600 hover:text-[#0F172A]"
                                }`}
                              >
                                {subHovered && !active && (
                                  <motion.span
                                    layoutId="glassHoverDesktop"
                                    transition={{ type: "spring", stiffness: 520, damping: 36 }}
                                    className={`absolute inset-0 rounded-lg ${
                                      isDark ? "bg-white/8" : "bg-slate-900/6"
                                    }`}
                                  />
                                )}
                                <span className="relative z-10 flex min-w-0 items-center gap-2">
                                  <span
                                    className={`h-2 w-2 shrink-0 rounded-full shadow-xs ${
                                      sub.dotColor ?? "bg-slate-400"
                                    }`}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </span>
                                {sub.count !== undefined && sub.count > 0 && (
                                  <span
                                    className={`relative z-10 shrink-0 text-[10.5px] font-bold tabular-nums ${
                                      isDark ? "text-slate-200" : "text-slate-700"
                                    }`}
                                  >
                                    {sub.count}
                                  </span>
                                )}
                                {sub.badge && (
                                  <span
                                    className={`relative z-10 shrink-0 rounded px-1 py-0.5 text-[9px] font-semibold ${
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
                isDark
                  ? "bg-white/8 text-slate-200 ring-1 ring-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                  : "bg-white/65 text-slate-700 ring-1 ring-slate-900/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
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
              <div className="flex items-center gap-1.5">
                {/* Compact Accent Palette Popover nested right beside Dark/Light switch */}
                <Popover.Root>
                  <Popover.Trigger asChild>
                    <button
                      type="button"
                      title="Chọn bảng màu nhấn"
                      aria-label="Chọn bảng màu nhấn"
                      className={`relative flex h-6 w-6 items-center justify-center rounded-lg transition-all hover:scale-105 active:scale-95 ${
                        isDark
                          ? "bg-white/8 text-slate-300 ring-1 ring-white/12 hover:bg-white/14 hover:text-white"
                          : "bg-slate-900/5 text-slate-600 ring-1 ring-slate-900/10 hover:bg-slate-900/10"
                      }`}
                    >
                      <Palette className="h-3 w-3" />
                      <span
                        className={`absolute right-0.5 bottom-0.5 h-1.5 w-1.5 rounded-full bg-[var(--accent)] ring-1 ${
                          isDark ? "ring-[#141b2a]" : "ring-white"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </Popover.Trigger>
                  <Popover.Portal>
                    <Popover.Content
                      side="top"
                      align="end"
                      sideOffset={10}
                      className={`no-print z-[80] w-64 rounded-2xl border p-2 shadow-2xl backdrop-blur-xl ${
                        isDark
                          ? "border-white/14 bg-[#141b2a]/95 text-slate-100"
                          : "border-slate-200 bg-white/95 text-[#0F172A]"
                      }`}
                    >
                      <div
                        className={`mb-1.5 border-b px-2.5 pb-2 pt-1 ${
                          isDark ? "border-white/10" : "border-slate-100"
                        }`}
                      >
                        <p className="text-xs font-bold">Bảng màu nhấn</p>
                        <p
                          className={`text-[10.5px] ${
                            isDark ? "text-slate-400" : "text-slate-500"
                          }`}
                        >
                          Đổi màu nút chính, tab đang chọn &amp; viền kính
                        </p>
                      </div>
                      <div className="space-y-0.5">
                        {(
                          [
                            {
                              k: "auto",
                              label: "Tự động theo trang",
                              desc: "Store: Rose · Ops: Teal · BI: Indigo",
                              dot: "bg-gradient-to-tr from-[#e11d48] via-[#10b981] to-[#6366f1]",
                            },
                            {
                              k: "rose",
                              label: "TechForge Rose",
                              desc: "Đỏ hồng thương hiệu",
                              dot: "bg-[#e11d48]",
                            },
                            {
                              k: "emerald",
                              label: "Calm Teal",
                              desc: "Xanh ngọc dịu mắt (Kho / Vận hành)",
                              dot: "bg-[#059669]",
                            },
                            {
                              k: "indigo",
                              label: "Executive Indigo",
                              desc: "Xanh tím dữ liệu (BI / Báo cáo)",
                              dot: "bg-[#4f46e5]",
                            },
                            {
                              k: "neutral",
                              label: "Minimal Slate",
                              desc: "Xám tối giản, ít phân tâm nhất",
                              dot: "bg-slate-500",
                            },
                          ] as Array<{ k: PaletteKey; label: string; desc: string; dot: string }>
                        ).map((opt) => {
                          const selected = palette === opt.k;
                          return (
                            <button
                              key={opt.k}
                              type="button"
                              onClick={() => setPalette(opt.k)}
                              className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                                selected
                                  ? "bg-[var(--accent-soft)] ring-1 ring-[var(--accent-ring)]"
                                  : isDark
                                    ? "hover:bg-white/8"
                                    : "hover:bg-slate-100"
                              }`}
                            >
                              <span
                                className={`h-4 w-4 shrink-0 rounded-full ring-1 ring-black/10 ${opt.dot}`}
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block text-[11.5px] font-semibold">
                                  {opt.label}
                                </span>
                                <span
                                  className={`block truncate text-[10px] ${
                                    isDark ? "text-slate-400" : "text-slate-500"
                                  }`}
                                >
                                  {opt.desc}
                                </span>
                              </span>
                              {selected && (
                                <Check
                                  className={`h-3.5 w-3.5 shrink-0 ${
                                    isDark ? "text-[var(--accent-text)]" : "text-[var(--accent-ink)]"
                                  }`}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </Popover.Content>
                  </Popover.Portal>
                </Popover.Root>

                <Switch.Root
                  ref={themeBtnRef}
                  checked={isDark}
                  onCheckedChange={() => handleToggleTheme(themeBtnRef.current)}
                  aria-label="Chuyển giao diện Dark / Light toàn dự án"
                  className={`relative h-5 w-9 cursor-pointer rounded-full transition-colors ${
                    isDark ? "bg-[var(--accent)] ring-1 ring-white/20" : "bg-slate-300 ring-1 ring-slate-400/30"
                  }`}
                >
                  <Switch.Thumb
                    style={{ backgroundColor: "#ffffff" }}
                    className="block h-4 w-4 translate-x-0.5 rounded-full shadow-sm transition-transform data-[state=checked]:translate-x-[18px]"
                  />
                </Switch.Root>
              </div>
            </div>
          ) : (
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button
                  ref={themeBtnRef}
                  type="button"
                  onClick={() => handleToggleTheme(themeBtnRef.current)}
                  aria-label="Chuyển giao diện Dark / Light"
                  className={`mx-auto flex h-9 w-9 items-center justify-center rounded-xl transition-all hover:scale-105 ${
                    isDark
                      ? "bg-white/10 text-sky-300 ring-1 ring-white/15 hover:bg-white/18"
                      : "bg-white/70 text-amber-500 ring-1 ring-slate-900/10 hover:bg-white"
                  }`}
                >
                  {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content
                  side="right"
                  sideOffset={16}
                  className={`z-[70] rounded-xl px-3 py-1.5 text-xs font-semibold shadow-2xl ${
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
              className={`flex items-center justify-between gap-2 rounded-2xl p-2 ${
                isDark
                  ? "bg-white/8 ring-1 ring-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                  : "bg-white/75 ring-1 ring-slate-900/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]"
              }`}
            >
              <Link
                href="/admin/profile"
                onClick={() => isMobile && setMobileOpen(false)}
                className="flex min-w-0 flex-1 items-center gap-2.5"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#E11D48] to-slate-800 text-[11px] font-extrabold text-white ring-2 ring-white/25">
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
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#E11D48] to-slate-800 text-[11px] font-extrabold text-white shadow-md ring-2 ring-white/30 transition-transform hover:scale-105"
                  >
                    {getInitials(user.fullName)}
                  </Link>
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Content
                    side="right"
                    sideOffset={16}
                    className={`z-[70] rounded-xl px-3 py-1.5 text-xs font-semibold shadow-2xl ${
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
    <Tooltip.Provider delayDuration={110}>
      <div className="admin-glass-canvas min-h-screen text-[#0F172A]">
        {/* Floating Rounded Glass Sidebar (Desktop — spring width morph!) */}
        <motion.aside
          initial={false}
          animate={{ width: collapsed ? 70 : 262 }}
          transition={SPRING_LAYOUT}
          className={`no-print glass-rim fixed top-3 bottom-3 left-3 z-30 hidden rounded-[26px] lg:block ${sidebarGlassClass}`}
        >
          {/* Edge Collapse Chevron Pill (giống video Glassy V5!) */}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
            aria-label={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
            className={`absolute top-7 -right-3 z-40 flex h-6 w-6 items-center justify-center rounded-full border shadow-lg transition-transform hover:scale-110 active:scale-95 ${
              isDark
                ? "border-white/30 bg-[#0F172A] text-white hover:bg-[#1E293B]"
                : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
            }`}
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>

          {renderSidebarContent(false)}
        </motion.aside>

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
                transition={SPRING_LAYOUT}
                className={`glass-rim fixed top-2.5 bottom-2.5 left-2.5 z-50 w-[274px] rounded-[26px] ${sidebarGlassClass}`}
              >
                {renderSidebarContent(true)}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main Column (spring synced ONLY on Desktop lg:+) */}
        <motion.div
          initial={false}
          animate={{ paddingLeft: isDesktop ? (collapsed ? 94 : 286) : 0 }}
          transition={SPRING_LAYOUT}
          className="flex min-h-screen flex-col"
        >
          {/* Floating Rounded Glass Topbar */}
          <header
            className={`no-print glass-rim sticky top-3 z-20 mx-3 mt-3 flex h-14 items-center justify-between gap-3 rounded-[20px] px-3.5 sm:mx-5 lg:mx-6 ${topbarGlassClass}`}
          >
            <div className="relative z-10 flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Mở menu quản trị"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border lg:hidden ${
                  isDark
                    ? "border-white/15 bg-white/8 text-slate-100"
                    : "border-slate-300/80 bg-white/80 text-slate-700"
                }`}
              >
                <Menu className="h-4 w-4" />
              </button>
              <p
                className={`truncate text-xs font-semibold sm:text-[13px] ${
                  isDark ? "text-slate-100" : "text-slate-700"
                }`}
              >
                {breadcrumb}
              </p>
            </div>

            <div className="relative z-10 flex shrink-0 items-center gap-2">
              {/* Compact Ctrl+K trigger */}
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className={`hidden h-8 items-center gap-2 rounded-xl px-2.5 text-xs font-medium transition-all hover:scale-[1.02] sm:inline-flex ${
                  isDark
                    ? "bg-white/10 text-slate-200 ring-1 ring-white/14 hover:bg-white/16"
                    : "bg-white/70 text-slate-600 ring-1 ring-slate-900/10 hover:bg-white"
                }`}
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Tìm nhanh TFO / SKU...</span>
                <kbd
                  className={`rounded px-1 py-0.5 text-[9.5px] font-bold ${
                    isDark ? "bg-white/14 text-slate-200" : "bg-slate-100 text-slate-600"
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
                className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all hover:scale-105 active:scale-95 ${
                  isDark
                    ? "bg-white/10 text-sky-300 ring-1 ring-white/15 hover:bg-white/18"
                    : "bg-white/70 text-amber-500 ring-1 ring-slate-900/10 hover:bg-white"
                }`}
              >
                {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              </button>

              <Link
                href="/"
                className={`hidden items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11.5px] font-semibold transition-all hover:scale-[1.02] sm:inline-flex ${
                  isDark
                    ? "bg-white/10 text-slate-100 ring-1 ring-white/14 hover:bg-white/16"
                    : "bg-white/70 text-slate-700 ring-1 ring-slate-900/10 hover:bg-white"
                }`}
              >
                <ExternalLink className="h-3 w-3" />
                Trang bán hàng
              </Link>

              <span
                className={`hidden rounded-lg px-2 py-1 text-[10px] font-extrabold tracking-wide ring-1 md:inline ${
                  isAdmin
                    ? isDark
                      ? "bg-[var(--accent-soft)] text-[var(--accent-text)] ring-[var(--accent-ring)]"
                      : "bg-[var(--accent-soft)] text-[var(--accent-ink)] ring-[var(--accent-ring)]"
                    : "bg-amber-500/18 text-amber-600 ring-amber-500/35"
                }`}
              >
                {user.role}
              </span>
            </div>
          </header>

          {/* Page Content */}
          <div className="flex-1 p-3 sm:p-5 lg:p-6">{children}</div>
        </motion.div>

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
