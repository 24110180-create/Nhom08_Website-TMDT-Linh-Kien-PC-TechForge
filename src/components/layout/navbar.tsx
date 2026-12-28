"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Cpu,
  LayoutDashboard,
  LogIn,
  Menu,
  ShieldCheck,
  ShoppingCart,
  Wrench,
  X,
} from "lucide-react";

const NAV_LINKS = [
  { href: "/products", label: "Linh kiện PC" },
  { href: "/build-pc", label: "Build PC Studio", icon: Wrench },
  { href: "/cart", label: "Giỏ hàng", icon: ShoppingCart },
  { href: "/checkout", label: "Thanh toán" },
  { href: "/verify-quote", label: "Xác thực báo giá", icon: ShieldCheck },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-slate-100">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-400">
            <Cpu className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-wide text-white">
              TECHFORGE PC
            </span>
            <span className="block font-mono text-[10px] text-cyan-400/90">
              NHÓM 08 · SKELETON MAIN
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? "bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/40"
                    : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                }`}
              >
                {Icon && <Icon className="h-4 w-4" />}
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link
            href="/admin/dashboard"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              pathname.startsWith("/admin")
                ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                : "border-slate-700 bg-slate-900 text-slate-200 hover:border-emerald-500/40 hover:text-emerald-300"
            }`}
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            Admin BI
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
          >
            <LogIn className="h-3.5 w-3.5" />
            Đăng nhập
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
          aria-label="Mở menu điều hướng"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-800 bg-slate-950 px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-slate-800"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex gap-2 border-t border-slate-800 pt-2">
              <Link
                href="/admin/dashboard"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-lg border border-slate-700 px-3 py-2 text-center text-xs font-semibold text-emerald-300"
              >
                Admin BI
              </Link>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-lg bg-cyan-500 px-3 py-2 text-center text-xs font-semibold text-slate-950"
              >
                Đăng nhập
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
