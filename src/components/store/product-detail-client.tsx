"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Wrench,
} from "lucide-react";
import { ProductImage } from "@/components/shared/product-image";
import type { CatalogItem } from "@/components/store/products-catalog";

interface ProductDetailClientProps {
  product: CatalogItem;
  related: CatalogItem[];
}

function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amount)}₫`;
}

export function ProductDetailClient({ product, related }: ProductDetailClientProps) {
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  function handleAddToCart() {
    try {
      const raw = window.localStorage.getItem("techforge_cart");
      const current = raw ? (JSON.parse(raw) as Array<{ slug: string; qty: number }>) : [];
      const existing = current.find((x) => x.slug === product.slug);
      const next = existing
        ? current.map((x) => (x.slug === product.slug ? { ...x, qty: x.qty + qty } : x))
        : [...current, { slug: product.slug, qty }];
      window.localStorage.setItem("techforge_cart", JSON.stringify(next));
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1800);
    } catch {
      // Bỏ qua lỗi storage ở môi trường hạn chế
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-8 px-3 py-6 sm:px-5 lg:px-6">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <Link
          href={`/products?category=${product.category}`}
          className="inline-flex items-center gap-1.5 font-semibold text-slate-200 hover:text-rose-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh mục {product.category}
        </Link>
        <span className="font-mono">SKU: {product.sku}</span>
      </div>

      <div className="grid gap-8 rounded-3xl border border-slate-800 bg-slate-900/75 p-5 lg:grid-cols-2 lg:p-8">
        <div className="flex aspect-square items-center justify-center rounded-2xl border border-slate-800 bg-slate-950/80 p-6">
          <ProductImage
            src={product.image}
            category={product.category}
            alt={product.name}
            className="h-full w-full object-contain"
          />
        </div>

        <div className="flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md bg-rose-600/20 px-2.5 py-1 font-semibold text-rose-300">
                {product.category}
              </span>
              <span className="rounded-md border border-slate-700 px-2.5 py-1 text-slate-300">
                {product.brand}
              </span>
              <span className="text-emerald-400">Còn {product.stock} sản phẩm</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {product.name}
            </h1>

            <p className="text-sm text-slate-300">{product.specSummary}</p>

            <div className="flex items-baseline gap-3 border-y border-slate-800 py-4">
              <span className="font-mono text-3xl font-bold tabular-nums text-rose-400">
                {formatVnd(product.promoPrice ?? product.price)}
              </span>
              {product.promoPrice && (
                <span className="font-mono text-sm tabular-nums text-slate-500 line-through">
                  {formatVnd(product.price)}
                </span>
              )}
            </div>

            <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4 text-xs">
              <div>
                <dt className="text-slate-400">Đánh giá</dt>
                <dd className="mt-0.5 font-mono font-semibold text-white">
                  {product.rating.toFixed(1)} / 5.0
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Bảo hành</dt>
                <dd className="mt-0.5 font-semibold text-white">Chính hãng 36 tháng</dd>
              </div>
            </dl>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-xl border border-slate-700 bg-slate-950/70">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Giảm số lượng"
                  className="p-2.5 text-slate-300 hover:text-white"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-10 text-center font-mono text-sm font-semibold tabular-nums text-white">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                  aria-label="Tăng số lượng"
                  className="p-2.5 text-slate-300 hover:text-white"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-500"
              >
                {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
                {added ? "Đã thêm vào giỏ hàng" : "Thêm vào giỏ hàng"}
              </button>

              <Link
                href={`/build-pc?slot=${product.category}&sku=${product.index}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm font-semibold text-slate-100 hover:border-rose-500/60"
              >
                <Wrench className="h-4 w-4 text-rose-400" />
                Đưa vào Build PC
              </Link>
            </div>

            <p className="inline-flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Hỗ trợ xuất hóa đơn VAT, kiểm tra tương thích miễn phí và giao hàng toàn quốc.
            </p>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-white">Cùng danh mục {product.category}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/products/${item.slug}`}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 transition hover:border-slate-700"
              >
                <div className="aspect-square rounded-xl bg-slate-950/80 p-3">
                  <ProductImage
                    src={item.image}
                    category={item.category}
                    alt={item.name}
                    className="h-full w-full object-contain"
                  />
                </div>
                <p className="mt-3 line-clamp-1 text-sm font-semibold text-white">{item.name}</p>
                <p className="mt-1 font-mono text-xs font-bold tabular-nums text-rose-400">
                  {formatVnd(item.promoPrice ?? item.price)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}