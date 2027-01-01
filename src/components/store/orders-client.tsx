"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Package, ShoppingBag } from "lucide-react";

interface OrderItem {
  sku: string;
  slug: string;
  name: string;
  qty: number;
  unitPrice: number;
}

interface LocalOrder {
  id: string;
  createdAt: string;
  status: string;
  customerName: string;
  phone: string;
  address: string;
  paymentMethod: "BANK_QR" | "COD";
  voucherCode: string | null;
  subtotal: number;
  discountAmount: number;
  total: number;
  items: OrderItem[];
}

interface OrdersClientProps {
  createdCode?: string;
}

function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amount)}₫`;
}

function readLocalOrders(): LocalOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem("techforge_local_orders");
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LocalOrder[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function OrdersClient({ createdCode }: OrdersClientProps) {
  const [orders] = useState<LocalOrder[]>(() => readLocalOrders());

  const highlighted = useMemo(
    () => (createdCode ? orders.find((o) => o.id === createdCode) : undefined),
    [orders, createdCode]
  );

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 px-3 py-6 sm:px-5 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/85 p-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-rose-400">
            Order History
          </p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold tracking-tight text-white">
            <Package className="h-6 w-6 text-rose-500" />
            Đơn hàng của bạn
          </h1>
        </div>
        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-500"
        >
          <ShoppingBag className="h-4 w-4" />
          Tiếp tục mua sắm
        </Link>
      </div>

      {createdCode && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3.5 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            Đã ghi nhận đơn hàng <strong className="font-mono">{createdCode}</strong>
            {highlighted ? ` (${highlighted.paymentMethod})` : ""}.
          </span>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-10 text-center">
          <p className="text-base font-bold text-white">Chưa có đơn hàng nào</p>
          <p className="mt-1 text-xs text-slate-400">
            Các đơn đặt từ /checkout (hoặc đồng bộ từ API /api/orders sau khi SV1 merge) sẽ hiển thị tại đây.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-white">{order.id}</span>
                    <span className="rounded-md bg-rose-600/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                      {order.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {order.customerName} · {order.phone} · {order.address}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-lg font-bold tabular-nums text-rose-400">
                    {formatVnd(order.total)}
                  </p>
                  <p className="text-[11px] text-slate-400">{order.paymentMethod}</p>
                </div>
              </div>

              <div className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
                {order.items.map((item) => (
                  <div
                    key={`${order.id}-${item.slug}`}
                    className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2"
                  >
                    <span className="truncate text-slate-200">
                      {item.qty}× {item.name}
                    </span>
                    <span className="ml-2 shrink-0 font-mono tabular-nums text-slate-400">
                      {formatVnd(item.unitPrice * item.qty)}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}