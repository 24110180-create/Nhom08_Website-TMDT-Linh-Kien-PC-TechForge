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
    <aside className="w-full shrink-0 lg:w-64 lg:self-start lg:sticky lg:top-24">
      <div className="rounded-[22px] ring-1 ring-white/[0.08] bg-white/[0.02] p-1.5">
        <div className="rounded-[16px] border border-white/[0.06] bg-[#0c0e15] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-3.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#38bdf8]">
                Admin Console
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-[#7a8298]">
                RBAC · STAFF / ADMIN
              </p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-[#38bdf8]">
              <Lock className="h-3.5 w-3.5" />
            </span>
          </div>

          <nav className="mt-3.5 space-y-1.5" aria-label="Admin navigation">
            {ADMIN_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/50 ${
                    active
                      ? "border border-sky-400/25 bg-sky-400/[0.1] text-[#f4f6fb] shadow-[inset_0_1px_0_rgba(56,189,248,0.18)]"
                      : "border border-transparent text-[#9aa3b8] hover:border-white/[0.06] hover:bg-white/[0.03] hover:text-[#f4f6fb]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 transition-colors duration-300 ${
                        active ? "text-[#38bdf8]" : "text-[#6c748a] group-hover:text-[#9aa3b8]"
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                      active
                        ? "bg-sky-400/15 text-[#7dd3fc]"
                        : "bg-white/[0.03] text-[#6c748a] group-hover:text-[#9aa3b8]"
                    }`}
                  >
                    {item.badge}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 rounded-xl border border-white/[0.07] bg-[#121520] p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9aa3b8]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#38bdf8]" />
              <span>Quyền truy cập</span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#7a8298]">
              Khu vực này dành cho <code className="font-mono text-[#e2e8f0]">STAFF</code> &amp;{" "}
              <code className="font-mono text-[#e2e8f0]">ADMIN</code>. SV3 sẽ gắn guard kiểm tra
              JWT/Session và ghi <code className="font-mono text-[#7dd3fc]">SecurityLog</code> khi bị
              truy cập trái phép.
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
