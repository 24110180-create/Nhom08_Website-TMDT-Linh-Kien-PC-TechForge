"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Lock, Package, ShieldCheck, ShoppingBag } from "lucide-react";

const ADMIN_ITEMS = [
  { href: "/admin/dashboard", label: "BI Dashboard", badge: "Analytics", icon: BarChart3 },
  { href: "/admin/products", label: "Quản lý Sản phẩm", badge: "Catalog", icon: Package },
  { href: "/admin/orders", label: "Quản lý Đơn hàng", badge: "Fulfill", icon: ShoppingBag },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full shrink-0 lg:sticky lg:top-24 lg:w-64 lg:self-start">
      <div className="rounded-3xl bg-slate-900/[0.03] p-1.5 ring-1 ring-slate-900/[0.06]">
        <div className="rounded-[calc(1.5rem-0.375rem)] bg-white p-4 shadow-[0_12px_30px_-16px_rgba(15,23,42,0.1)]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600">
                Admin Console
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                RBAC · STAFF / ADMIN
              </p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/70">
              <Lock className="h-3.5 w-3.5" />
            </span>
          </div>

          <nav className="mt-3.5 space-y-1.5" aria-label="Admin navigation">
            {ADMIN_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
                    active
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600 hover:bg-[#F6F7FB] hover:text-slate-950"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 transition-colors ${
                        active ? "text-blue-400" : "text-slate-400 group-hover:text-slate-700"
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                      active
                        ? "bg-white/15 text-slate-200"
                        : "bg-[#EEF1F7] text-slate-500 group-hover:text-slate-700"
                    }`}
                  >
                    {item.badge}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
              <span>Quyền truy cập</span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
              Khu vực này dành cho <code className="font-mono font-semibold text-slate-900">STAFF</code>{" "}
              &amp; <code className="font-mono font-semibold text-slate-900">ADMIN</code>. SV3 sẽ
              gắn guard kiểm tra JWT/Session và ghi{" "}
              <code className="font-mono font-semibold text-blue-700">SecurityLog</code> khi bị
              truy cập trái phép.
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
