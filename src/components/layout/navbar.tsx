"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Cpu,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  ShoppingCart,
  User,
  Wrench,
  X,
} from "lucide-react";

interface NavUser {
  id: string;
  email: string;
  fullName: string;
  role: "CUSTOMER" | "STAFF" | "ADMIN";
}

const NAV_LINKS = [
  { href: "/products", label: "Linh kiện" },
  { href: "/build-pc", label: "Build PC", icon: Wrench },
  { href: "/cart", label: "Giỏ hàng", icon: ShoppingCart },
  { href: "/verify-quote", label: "Xác thực PDF", icon: ShieldCheck },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<NavUser | null>(null);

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

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-900/90 text-white backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E11D48] text-white shadow-sm">
            <Cpu className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-extrabold tracking-tight text-white">
              TECHFORGE <span className="text-rose-400">PC</span>
            </span>
            <span className="block font-mono text-[10px] tracking-wider text-slate-400">
              BUILD PC &amp; HARDWARE
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Điều hướng chính">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                  active
                    ? "bg-white/15 text-white"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                {Icon && <Icon className="h-4 w-4 text-rose-400" />}
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              {user.role === "ADMIN" && (
                <Link
                  href="/admin/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition-all hover:bg-rose-500/25 active:scale-95"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  BI Dashboard
                </Link>
              )}
              {(user.role === "STAFF" || user.role === "ADMIN") && (
                <Link
                  href="/admin/operations"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-all hover:bg-slate-700 active:scale-95"
                >
                  <Package className="h-3.5 w-3.5 text-emerald-400" />
                  Vận hành
                </Link>
              )}
              <Link
                href="/account"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-white/20"
              >
                <User className="h-3.5 w-3.5 text-rose-300" />
                <span className="max-w-[120px] truncate">{user.fullName}</span>
                <span className="rounded bg-rose-600/80 px-1.5 py-0.5 font-mono text-[9px]">
                  {user.role}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Đăng xuất"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 text-slate-300 transition-all hover:border-rose-500/50 hover:text-rose-300 active:scale-95"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#BE123C] active:scale-95"
            >
              <User className="h-3.5 w-3.5" />
              Đăng nhập
            </Link>
          )}
        </div>

        {/* Mobile Drawer Button */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 md:hidden"
          aria-label="Mở menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Menu Drawer */}
      {open && (
        <div className="border-t border-slate-800 bg-slate-900 px-4 py-3 md:hidden">
          <div className="space-y-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="mt-3 border-t border-slate-800 pt-3">
            {user ? (
              <div className="space-y-2">
                <Link
                  href="/account"
                  onClick={() => setOpen(false)}
                  className="block rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-white"
                >
                  {user.fullName} ({user.role})
                </Link>
                {(user.role === "STAFF" || user.role === "ADMIN") && (
                  <Link
                    href="/admin/operations"
                    onClick={() => setOpen(false)}
                    className="block rounded-lg bg-slate-800 px-3 py-2 text-sm text-emerald-300"
                  >
                    Vận hành kho &amp; đơn
                  </Link>
                )}
                {user.role === "ADMIN" && (
                  <Link
                    href="/admin/dashboard"
                    onClick={() => setOpen(false)}
                    className="block rounded-lg bg-rose-600/20 px-3 py-2 text-sm font-semibold text-rose-300"
                  >
                    Admin BI Dashboard
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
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
                onClick={() => setOpen(false)}
                className="block rounded-lg bg-[#E11D48] px-4 py-2 text-center text-sm font-bold text-white"
              >
                Đăng nhập
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
