"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  BarChart3,
  Cpu,
  ShieldCheck,
  ShoppingCart,
  Wrench,
} from "lucide-react";

const NAV_LINKS = [
  { href: "/products", label: "Linh kiện" },
  { href: "/build-pc", label: "Build PC", icon: Wrench },
  { href: "/cart", label: "Giỏ hàng", icon: ShoppingCart },
  { href: "/checkout", label: "Thanh toán" },
  { href: "/orders", label: "Đơn hàng" },
  { href: "/verify-quote", label: "Xác thực QR", icon: ShieldCheck },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <div className="mx-auto max-w-7xl rounded-2xl border border-white/10 bg-[#0c0e15]/80 shadow-[0_16px_40px_-14px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]">
        <div className="flex h-14 items-center justify-between px-4 sm:px-5">
          {/* Brand */}
          <Link
            href="/"
            className="group flex items-center gap-3 text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 focus-visible:rounded-xl"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-400/10 text-sky-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105">
              <Cpu className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <div className="leading-none">
              <span className="block text-sm font-bold tracking-tight text-white">
                TECHFORGE <span className="text-sky-400">PC</span>
              </span>
              <span className="mt-1 block font-mono text-[10px] tracking-wider text-slate-400">
                NHÓM 08 · MAIN SKELETON
              </span>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Điều hướng chính">
            {NAV_LINKS.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] font-medium transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                    active
                      ? "bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] ring-1 ring-white/15"
                      : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-100"
                  }`}
                >
                  {Icon && (
                    <Icon
                      className={`h-3.5 w-3.5 ${active ? "text-sky-400" : "text-slate-400"}`}
                      strokeWidth={1.75}
                    />
                  )}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop actions */}
          <div className="hidden items-center gap-2 lg:flex">
            <Link
              href="/admin/dashboard"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] ${
                pathname.startsWith("/admin")
                  ? "border-sky-400/50 bg-sky-400/15 text-sky-300"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:bg-white/[0.07] hover:text-white"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5 text-sky-400" strokeWidth={1.8} />
              Admin BI
            </Link>

            <Link
              href="/login"
              className="group inline-flex items-center gap-2 rounded-full bg-sky-400 py-1 pr-1 pl-3.5 text-xs font-semibold text-slate-950 shadow-[0_6px_20px_-6px_rgba(56,189,248,0.6)] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-sky-300 active:scale-[0.97]"
            >
              <span>Đăng nhập</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-950/15 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
            </Link>
          </div>

          {/* Animated hamburger */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-200 transition hover:bg-white/10 lg:hidden"
            aria-label="Mở menu điều hướng"
            aria-expanded={open}
          >
            <span
              className={`absolute h-0.5 w-4 rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                open ? "rotate-45" : "-translate-y-1.5"
              }`}
            />
            <span
              className={`absolute h-0.5 w-4 rounded-full bg-current transition-all duration-200 ${
                open ? "opacity-0" : "opacity-100"
              }`}
            />
            <span
              className={`absolute h-0.5 w-4 rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                open ? "-rotate-45" : "translate-y-1.5"
              }`}
            />
          </button>
        </div>

        {/* Mobile drawer */}
        {open && (
          <div className="border-t border-white/10 px-3 py-3 lg:hidden">
            <div className="grid gap-1">
              {NAV_LINKS.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
                      active
                        ? "bg-white/10 text-white"
                        : "text-slate-300 hover:bg-white/[0.05]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
                <Link
                  href="/admin/dashboard"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-center text-xs font-semibold text-sky-300"
                >
                  Admin BI
                </Link>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="rounded-xl bg-sky-400 px-3 py-2 text-center text-xs font-semibold text-slate-950"
                >
                  Đăng nhập
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
