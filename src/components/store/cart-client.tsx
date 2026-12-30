"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Wrench,
} from "lucide-react";
import { ProductImage } from "@/components/shared/product-image";
import type { CatalogItem } from "@/components/store/products-catalog";

interface CartEntry {
  slug: string;
  qty: number;
}

interface CartClientProps {
  items: CatalogItem[];
}

function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amount)}₫`;
}

function readInitialCart(): CartEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem("techforge_cart");
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartEntry[];
    return Array.isArray(parsed)
      ? parsed.filter((x) => x && typeof x.slug === "string" && Number(x.qty) > 0)
      : [];
  } catch {
    return [];
  }
}

export function CartClient({ items }: CartClientProps) {
  const [entries, setEntries] = useState<CartEntry[]>(() => readInitialCart());

  const bySlug = useMemo(() => {
    const map = new Map<string, CatalogItem>();
    for (const item of items) map.set(item.slug, item);
    return map;
  }, [items]);

  const rows = useMemo(
    () =>
      entries
        .map((entry) => {
          const item = bySlug.get(entry.slug);
          if (!item) return null;
          const unitPrice = item.promoPrice ?? item.price;
          return {
            entry,
            item,
            unitPrice,
            lineTotal: unitPrice * entry.qty,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [entries, bySlug]
  );

  function saveEntries(next: CartEntry[]) {
    setEntries(next);
    try {
      window.localStorage.setItem("techforge_cart", JSON.stringify(next));
    } catch {
      // Bỏ qua lỗi storage
    }
  }

  function updateQty(slug: string, delta: number) {
    const next = entries
      .map((x) => (x.slug === slug ? { ...x, qty: x.qty + delta } : x))
      .filter((x) => x.qty > 0);
    saveEntries(next);
  }

  function removeItem(slug: string) {
    saveEntries(entries.filter((x) => x.slug !== slug));
  }

  function clearCart() {
    saveEntries([]);
  }

  const subtotal = rows.reduce((sum, r) => sum + r.lineTotal, 0);
  const totalQty = rows.reduce((sum, r) => sum + r.entry.qty, 0);

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 px-3 py-6 sm:px-5 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/85 p-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-rose-400">
            Shopping Cart
          </p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold tracking-tight text-white">
            <ShoppingBag className="h-6 w-6 text-rose-500" />
            Giỏ hàng ({totalQty})
          </h1>
        </div>
        {rows.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:border-rose-500/60 hover:text-rose-200"
          >
            Xóa toàn bộ
          </button>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-10 text-center">
          <p className="text-base font-bold text-white">Giỏ hàng đang trống</p>
          <p className="mt-1 text-xs text-slate-400">
            Chọn linh kiện từ danh mục hoặc cấu hình trọn bộ trong Build PC Studio.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/products"
              className="rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-500"
            >
              Khám phá danh mục
            </Link>
            <Link
              href="/build-pc"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-slate-600"
            >
              <Wrench className="h-3.5 w-3.5 text-rose-400" />
              Build PC Studio
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-3">
            {rows.map(({ entry, item, unitPrice, lineTotal }) => (
              <div
                key={item.slug}
                className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4">
                  <Link
                    href={`/products/${item.slug}`}
                    className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-950/80 p-2"
                  >
                    <ProductImage
                      src={item.image}
                      category={item.category}
                      alt={item.name}
                      className="h-full w-full object-contain"
                    />
                  </Link>
                  <div>
                    <p className="font-mono text-[11px] text-slate-400">{item.sku}</p>
                    <Link
                      href={`/products/${item.slug}`}
                      className="text-sm font-bold text-white hover:text-rose-300"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-300">
                      {formatVnd(unitPrice)} / SP
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="inline-flex items-center rounded-xl border border-slate-700 bg-slate-950/75">
                    <button
                      type="button"
                      onClick={() => updateQty(item.slug, -1)}
                      aria-label="Giảm số lượng"
                      className="p-2 text-slate-300 hover:text-white"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-8 text-center font-mono text-xs font-semibold tabular-nums text-white">
                      {entry.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.slug, 1)}
                      aria-label="Tăng số lượng"
                      className="p-2 text-slate-300 hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <span className="min-w-28 text-right font-mono text-sm font-bold tabular-nums text-rose-400">
                    {formatVnd(lineTotal)}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeItem(item.slug)}
                    aria-label={`Xóa ${item.name}`}
                    className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="h-fit space-y-4 rounded-2xl border border-slate-800 bg-slate-900/85 p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Tổng kết đơn hàng
            </h2>
            <dl className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-slate-400">Số lượng sản phẩm</dt>
                <dd className="font-mono font-semibold tabular-nums text-white">{totalQty}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-400">Phí vận chuyển</dt>
                <dd className="font-semibold text-emerald-400">Miễn phí</dd>
              </div>
              <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                <dt className="font-semibold text-slate-200">Tạm tính</dt>
                <dd className="font-mono text-xl font-bold tabular-nums text-rose-400">
                  {formatVnd(subtotal)}
                </dd>
              </div>
            </dl>
            <Link
              href="/checkout"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-xs font-semibold text-white transition hover:bg-rose-500"
            >
              Tiến hành thanh toán
              <ArrowRight className="h-4 w-4" />
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}