"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  BarChart3,
  Cpu,
  ShieldCheck,
  ShoppingCart,
  Wrench,
  X,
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
  const [lastPathname, setLastPathname] = useState(pathname);

  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    if (open) {
      setOpen(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-900/95 text-white backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center justify-between gap-4 px-3 sm:px-5 lg:px-6">
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-3 focus-visible:rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
              <Cpu className="h-4 w-4" strokeWidth={1.85} />
            </span>
            <div className="leading-none">
              <span className="block text-sm font-bold tracking-tight text-white">
                TechForge <span className="text-rose-400">PC</span>
              </span>
              <span className="mt-1 block font-mono text-[10px] tracking-wider text-slate-400">
                NHÓM 08 · STOREFRONT
              </span>
            </div>
          </Link>

          <nav
            className="hidden items-center gap-1 lg:flex"
            aria-label="Điều hướng chính"
          >
            {NAV_LINKS.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] font-medium transition ${
                    active
                      ? "bg-white/12 font-semibold text-white"
                      : "text-slate-300 hover:bg-white/8 hover:text-white"
                  }`}
                >
                  {Icon && (
                    <Icon
                      className={`h-3.5 w-3.5 ${
                        active ? "text-rose-400" : "text-slate-400"
                      }`}
                      strokeWidth={1.75}
                    />
                  )}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <Link
              href="/admin/dashboard"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                pathname.startsWith("/admin")
                  ? "border-rose-500/40 bg-rose-500/15 text-rose-200"
                  : "border-slate-700 bg-slate-800/80 text-slate-200 hover:border-slate-600 hover:bg-slate-800"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5 text-rose-400" strokeWidth={1.75} />
              Admin BI
            </Link>

            <Link
              href="/login"
              className="group inline-flex items-center gap-2 rounded-full bg-rose-600 py-1 pr-1 pl-3.5 text-xs font-semibold text-white transition hover:bg-rose-500 active:scale-[0.98]"
            >
              <span>Đăng nhập</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-100 transition hover:bg-slate-700 lg:hidden"
            aria-label="Mở menu điều hướng"
            aria-expanded={open}
          >
            <span
              className={`absolute h-0.5 w-4 rounded-full bg-current transition-all duration-200 ${
                open ? "rotate-45" : "-translate-y-1.5"
              }`}
            />
            <span
              className={`absolute h-0.5 w-4 rounded-full bg-current transition-all duration-200 ${
                open ? "opacity-0" : "opacity-100"
              }`}
            />
            <span
              className={`absolute h-0.5 w-4 rounded-full bg-current transition-all duration-200 ${
                open ? "-rotate-45" : "translate-y-1.5"
              }`}
            />
          </button>
        </div>
      </header>

      {open && (
        <div
          className="fixed inset-0 z-[70] flex h-[100dvh] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu điều hướng di động"
        >
          <button
            type="button"
            aria-label="Đóng menu"
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
          />
          <aside className="relative z-10 ml-auto flex h-full w-80 max-w-[85vw] flex-col border-l border-slate-800 bg-slate-900 p-4 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-sm font-bold">
                TechForge <span className="text-rose-400">PC</span>
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
                aria-label="Đóng menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="mt-3 flex flex-1 flex-col gap-1 overflow-y-auto">
              {NAV_LINKS.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-white/12 font-semibold text-white"
                        : "text-slate-300 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="grid grid-cols-2 gap-2 border-t border-slate-800 pt-3">
              <Link
                href="/admin/dashboard"
                onClick={() => setOpen(false)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-center text-xs font-semibold text-slate-100 hover:bg-slate-700"
              >
                Admin BI
              </Link>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="rounded-xl bg-rose-600 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-rose-500"
              >
                Đăng nhập
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}