"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  ShieldCheck,
  Store,
} from "lucide-react";
import { useAuth } from "@/components/providers/app-providers";

const adminLinks = [
  {
    href: "/admin/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/products",
    label: "Quản lý sản phẩm",
    icon: Package,
    roles: ["ADMIN", "STAFF"],
  },
  {
    href: "/admin/orders",
    label: "Quản lý đơn hàng",
    icon: ShoppingCart,
    roles: ["ADMIN", "STAFF"],
  },
];

export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { user, loading } = useAuth();

  const visibleLinks = adminLinks.filter(
    (link) => user && link.roles.includes(user.role),
  );

  return (
    <div className="min-h-screen bg-slate-950">
      <header className="border-b border-slate-800 bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-3">
                <ShieldCheck className="h-6 w-6 text-cyan-400" />
              </div>

              <div>
                <h1 className="text-lg font-bold text-slate-100">
                  TechForge Admin
                </h1>
                <p className="text-sm text-slate-400">
                  Trung tâm quản trị hệ thống
                </p>
              </div>
            </div>

            {loading ? (
              <span className="text-sm text-slate-400">
                Đang xác thực...
              </span>
            ) : user ? (
              <div className="flex items-center gap-3">
                <span className="hidden text-sm text-slate-300 sm:block">
                  {user.fullName}
                </span>

                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    user.role === "ADMIN"
                      ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-400"
                      : "border-slate-700 bg-slate-800 text-slate-300"
                  }`}
                >
                  {user.role}
                </span>
              </div>
            ) : null}
          </div>

          <nav
            aria-label="Điều hướng quản trị"
            className="mt-4 flex flex-wrap items-center gap-2"
          >
            {!loading &&
              visibleLinks.map((link) => {
                const Icon = link.icon;

                const active =
                  pathname === link.href ||
                  pathname.startsWith(`${link.href}/`);

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-400"
                        : "border-transparent text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {link.label}
                  </Link>
                );
              })}

            <Link
              href="/"
              className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 sm:ml-auto"
            >
              <Store className="h-4 w-4" />
              Về cửa hàng
            </Link>
          </nav>
        </div>
      </header>

      {children}
    </div>
  );
}