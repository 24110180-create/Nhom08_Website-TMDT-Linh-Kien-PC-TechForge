"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  Boxes,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Cpu,
  Database,
  ExternalLink,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Search,
  Tag,
  UserCircle2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

interface AdminUserInfo {
  id: string;
  email: string;
  fullName: string;
  role: "STAFF" | "ADMIN";
}

interface NavItem {
  label: string;
  href: string;
  match: (pathname: string, tab: string | null) => boolean;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

function buildNavGroups(role: "STAFF" | "ADMIN"): NavGroup[] {
  const opsGroup: NavGroup = {
    title: role === "STAFF" ? "Vận hành hằng ngày" : "Giám sát Vận hành",
    items: [
      {
        label: "Việc cần làm",
        href: "/admin/operations?tab=overview",
        match: (p, t) => p === "/admin/operations" && (!t || t === "overview" || t === "inventory"),
        icon: LayoutDashboard,
      },
      {
        label: "Linh kiện & Specs",
        href: "/admin/operations?tab=products",
        match: (p, t) => p === "/admin/operations" && t === "products",
        icon: Boxes,
      },
      {
        label: "Duyệt Đơn hàng",
        href: "/admin/operations?tab=orders",
        match: (p, t) => p === "/admin/operations" && t === "orders",
        icon: ClipboardList,
      },
      {
        label: "Chứng từ PDF",
        href: "/admin/operations?tab=verify",
        match: (p, t) => p === "/admin/operations" && t === "verify",
        icon: FileCheck2,
      },
    ],
  };

  if (role === "STAFF") {
    return [
      opsGroup,
      {
        title: "Tham khảo từ Chủ",
        items: [
          {
            label: "Khuyến mãi & Voucher",
            href: "/admin/operations?tab=promotions",
            match: (p, t) => p === "/admin/operations" && t === "promotions",
            icon: Tag,
            badge: "Chỉ xem",
          },
        ],
      },
      {
        title: "Cá nhân",
        items: [
          {
            label: "Hồ sơ Nhân viên",
            href: "/admin/profile",
            match: (p) => p === "/admin/profile",
            icon: UserCircle2,
          },
        ],
      },
    ];
  }

  // ADMIN
  return [
    {
      title: "Chiến lược & Quản trị",
      items: [
        {
          label: "BI Dashboard",
          href: "/admin/dashboard",
          match: (p, t) => p === "/admin/dashboard" && (!t || t === "bi"),
          icon: BarChart3,
        },
        {
          label: "Tài khoản & Role",
          href: "/admin/dashboard?tab=users",
          match: (p, t) => p === "/admin/dashboard" && t === "users",
          icon: Users,
        },
        {
          label: "UTM / Voucher / Cron",
          href: "/admin/dashboard?tab=marketing",
          match: (p, t) => p === "/admin/dashboard" && t === "marketing",
          icon: Megaphone,
        },
        {
          label: "Data Summary",
          href: "/admin/dashboard?tab=summary",
          match: (p, t) => p === "/admin/dashboard" && t === "summary",
          icon: Database,
        },
      ],
    },
    opsGroup,
    {
      title: "Cá nhân",
      items: [
        {
          label: "Hồ sơ Quản trị",
          href: "/admin/profile",
          match: (p) => p === "/admin/profile",
          icon: UserCircle2,
        },
      ],
    },
  ];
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

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");

  const groups = buildNavGroups(user.role);
  const breadcrumb = getBreadcrumb(pathname, activeTab);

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

  function handleQuickSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = quickQuery.trim();
    if (!q) return;
    const upper = q.toUpperCase();
    if (upper.startsWith("QT-") || upper.startsWith("INV-")) {
      router.push(`/admin/operations?tab=verify&code=${encodeURIComponent(upper)}`);
    } else if (upper.startsWith("TFO-")) {
      router.push(`/admin/operations?tab=orders&q=${encodeURIComponent(upper)}`);
    } else {
      router.push(`/admin/operations?tab=products&q=${encodeURIComponent(q)}`);
    }
    setMobileOpen(false);
  }

  function renderSidebarContent(isMobile = false) {
    const showText = isMobile || !collapsed;
    return (
      <div className="flex h-full flex-col bg-[#0F172A] text-slate-100">
        {/* Brand Header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-800 px-3.5">
          <Link
            href={user.role === "ADMIN" ? "/admin/dashboard" : "/admin/operations"}
            onClick={() => setMobileOpen(false)}
            className="flex min-w-0 items-center gap-2.5"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E11D48] text-white shadow-sm">
              <Cpu className="h-4 w-4" />
            </span>
            {showText && (
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-extrabold tracking-tight text-white">
                  TECHFORGE <span className="text-rose-400">OPS</span>
                </p>
                <p className="text-[10px] font-medium text-slate-400">
                  {user.role === "ADMIN" ? "Executive Portal" : "Staff Workspace"}
                </p>
              </div>
            )}
          </Link>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Đóng menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              title={collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
              className="hidden h-7 w-7 items-center justify-center rounded-md border border-slate-700/80 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white lg:flex"
            >
              {collapsed ? (
                <ChevronRight className="h-3.5 w-3.5" />
              ) : (
                <ChevronLeft className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
          {groups.map((grp) => (
            <div key={grp.title}>
              {showText && (
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {grp.title}
                </p>
              )}
              <ul className="space-y-0.5">
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.match(pathname, activeTab);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        title={!showText ? item.label : undefined}
                        className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[12.5px] font-medium transition-all ${
                          active
                            ? "bg-[#E11D48] text-white shadow-sm"
                            : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                        } ${!showText ? "justify-center" : ""}`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" />
                          {showText && <span className="truncate">{item.label}</span>}
                        </span>
                        {showText && item.badge && (
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-semibold ${
                              active
                                ? "bg-white/20 text-white"
                                : "bg-slate-800 text-amber-300"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom Store Link + Logout */}
        <div className="space-y-1 border-t border-slate-800 p-2.5">
          <Link
            href="/"
            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white ${
              !showText ? "justify-center" : ""
            }`}
            title={!showText ? "Về trang bán hàng" : undefined}
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            {showText && <span className="truncate">Về trang bán hàng</span>}
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/15 hover:text-rose-200 ${
              !showText ? "justify-center" : ""
            }`}
            title={!showText ? "Đăng xuất" : undefined}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {showText && <span>Đăng xuất</span>}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Fixed Desktop Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-30 hidden border-r border-slate-800 transition-all duration-200 lg:block ${
          collapsed ? "w-[74px]" : "w-[252px]"
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-[264px] shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div
        className={`flex min-h-screen flex-col transition-all duration-200 ${
          collapsed ? "lg:pl-[74px]" : "lg:pl-[252px]"
        }`}
      >
        {/* Slim Sticky Topbar */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-3 backdrop-blur-md sm:px-5 lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu quản trị"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-500 sm:text-[13px]">
                {breadcrumb}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* Quick TFO / SKU / QT Search */}
            <form onSubmit={handleQuickSearch} className="relative hidden md:block">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Tìm nhanh TFO- / SKU / QT-..."
                className="h-8 w-56 rounded-lg border border-slate-200 bg-[#F8FAFC] pr-2.5 pl-8 text-xs text-[#0F172A] outline-none transition-all focus:w-64 focus:border-[#E11D48] focus:bg-white focus:ring-2 focus:ring-rose-500/15 xl:w-64"
              />
            </form>

            <Link
              href="/"
              className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 sm:inline-flex"
            >
              <ExternalLink className="h-3 w-3" />
              Trang bán hàng
            </Link>

            <Link
              href="/admin/profile"
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A] transition-colors hover:border-rose-300 hover:bg-rose-50/40"
            >
              <span className="max-w-[110px] truncate">{user.fullName}</span>
              <span
                className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold tracking-wide ${
                  user.role === "ADMIN"
                    ? "bg-rose-100 text-[#E11D48]"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {user.role}
              </span>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 p-3 sm:p-5 lg:p-6">{children}</div>
      </div>
    </div>
  );
}
