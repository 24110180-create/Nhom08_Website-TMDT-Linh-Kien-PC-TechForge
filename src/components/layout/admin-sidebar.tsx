"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Lock, Package, ShoppingBag } from "lucide-react";

const ADMIN_ITEMS = [
  { href: "/admin/dashboard", label: "BI Dashboard", icon: BarChart3 },
  { href: "/admin/products", label: "Quản lý Sản phẩm", icon: Package },
  { href: "/admin/orders", label: "Quản lý Đơn hàng", icon: ShoppingBag },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full shrink-0 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:w-64 lg:self-start">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            Khu vực Quản trị
          </p>
          <p className="text-[11px] text-slate-400">RBAC: STAFF / ADMIN</p>
        </div>
        <Lock className="h-4 w-4 text-emerald-400" />
      </div>

      <nav className="mt-3 flex flex-col gap-1">
        {ADMIN_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                active
                  ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40"
                  : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-[11px] leading-relaxed text-amber-200/90">
        SV1 cần gắn middleware / guard kiểm tra JWT role <code>ADMIN</code> cho{" "}
        <code>/admin/dashboard</code> &amp; <code>/api/analytics/*</code>, trả{" "}
        <code>403</code> + ghi <code>SecurityLog</code> khi truy cập trái phép.
      </div>
    </aside>
  );
}
