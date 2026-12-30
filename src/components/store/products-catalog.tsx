"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Wrench,
} from "lucide-react";
import { ProductImage } from "@/components/shared/product-image";

export interface CatalogItem {
  index: number;
  slug: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  promoPrice?: number;
  stock: number;
  rating: number;
  image: string;
  specSummary: string;
}

interface ProductsCatalogProps {
  items: CatalogItem[];
  initialCategory?: string;
  initialPromo?: string;
  initialQuery?: string;
  initialSku?: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  ALL: "Táº¥t cáº£ (75)",
  CPU: "CPU",
  MAINBOARD: "Mainboard",
  RAM: "RAM",
  VGA: "VGA",
  SSD: "SSD NVMe",
  PSU: "PSU",
  CASE: "Case",
  COOLER: "Táº£n nhiá»‡t",
  MONITOR: "MÃ n hÃ¬nh",
  KEYBOARD: "BÃ n phÃ­m",
  MOUSE: "Chuá»™t",
};

const PRICE_RANGES = [
  { id: "ALL", label: "Má»i má»©c giÃ¡", min: 0, max: Number.POSITIVE_INFINITY },
  { id: "UNDER_3M", label: "DÆ°á»›i 3 triá»‡u", min: 0, max: 3_000_000 },
  { id: "3M_10M", label: "3 â€“ 10 triá»‡u", min: 3_000_000, max: 10_000_000 },
  { id: "OVER_10M", label: "TrÃªn 10 triá»‡u", min: 10_000_000, max: Number.POSITIVE_INFINITY },
] as const;

function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amount)}â‚«`;
}

export function ProductsCatalog({
  items,
  initialCategory = "ALL",
  initialPromo = "",
  initialQuery = "",
  initialSku = "",
}: ProductsCatalogProps) {
  const normalizedInitCat = initialCategory.toUpperCase();
  const [category, setCategory] = useState<string>(
    CATEGORY_LABELS[normalizedInitCat] ? normalizedInitCat : "ALL"
  );
  const [onlyFlash, setOnlyFlash] = useState<boolean>(initialPromo === "flash");
  const [query, setQuery] = useState<string>(initialQuery || initialSku);
  const [priceRangeId, setPriceRangeId] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">("featured");
  const [page, setPage] = useState<number>(1);
  const [addedSlug, setAddedSlug] = useState<string | null>(null);

  const pageSize = 18;

  const filtered = useMemo(() => {
    const range = PRICE_RANGES.find((r) => r.id === priceRangeId) ?? PRICE_RANGES[0];
    const q = query.trim().toLowerCase();

    const list = items.filter((item) => {
      if (category !== "ALL" && item.category !== category) return false;
      if (onlyFlash && !item.promoPrice) return false;
      const effectivePrice = item.promoPrice ?? item.price;
      if (effectivePrice < range.min || effectivePrice > range.max) return false;
      if (q) {
        const hay = `${item.name} ${item.sku} ${item.brand} ${item.category} ${item.specSummary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => (a.promoPrice ?? a.price) - (b.promoPrice ?? b.price));
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => (b.promoPrice ?? b.price) - (a.promoPrice ?? a.price));
    }
    return list;
  }, [items, category, onlyFlash, query, priceRangeId, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  function handleAddToCart(item: CatalogItem) {
    try {
      const raw = window.localStorage.getItem("techforge_cart");
      const current = raw ? (JSON.parse(raw) as Array<{ slug: string; qty: number }>) : [];
      const existing = current.find((x) => x.slug === item.slug);
      const next = existing
        ? current.map((x) => (x.slug === item.slug ? { ...x, qty: x.qty + 1 } : x))
        : [...current, { slug: item.slug, qty: 1 }];
      window.localStorage.setItem("techforge_cart", JSON.stringify(next));
      setAddedSlug(item.slug);
      window.setTimeout(() => {
        setAddedSlug((prev) => (prev === item.slug ? null : prev));
      }, 1500);
    } catch {
      // Bá» qua lá»—i storage á»Ÿ mÃ´i trÆ°á»ng háº¡n cháº¿
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 px-3 py-6 sm:px-5 lg:px-6">
      {/* Header & Search Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/85 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-rose-400">
            Catalog Â· 11 Danh Má»¥c
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            Danh má»¥c Linh kiá»‡n PC
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Hiá»ƒn thá»‹ <span className="font-semibold text-slate-200">{filtered.length}</span> / {items.length} SKU Ä‘á»“ng bá»™ tá»« manifest áº£nh.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[240px] flex-1 sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="TÃ¬m tÃªn, SKU, hÃ£ng, thÃ´ng sá»‘..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950/75 py-2 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 focus:border-rose-500 focus:outline-none"
            />
          </div>

          <select
            aria-label="Sáº¯p xáº¿p sáº£n pháº©m"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "featured" | "price-asc" | "price-desc")}
            className="rounded-xl border border-slate-700 bg-slate-950/75 px-3 py-2 text-xs text-slate-100 focus:border-rose-500 focus:outline-none"
          >
            <option value="featured">Ná»•i báº­t</option>
            <option value="price-asc">GiÃ¡: Tháº¥p â†’ Cao</option>
            <option value="price-desc">GiÃ¡: Cao â†’ Tháº¥p</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setOnlyFlash((v) => !v);
              setPage(1);
            }}
            className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              onlyFlash
                ? "border-rose-500 bg-rose-600 text-white"
                : "border-slate-700 bg-slate-950/60 text-slate-200 hover:border-slate-600"
            }`}
          >
            Flash Sale
          </button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {Object.entries(CATEGORY_LABELS).map(([code, label]) => {
          const active = category === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => {
                setCategory(code);
                setPage(1);
              }}
              className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "border-rose-500 bg-rose-600 text-white"
                  : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        {/* Sidebar Filter */}
        <aside className="h-fit rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200">
            <SlidersHorizontal className="h-4 w-4 text-rose-400" />
            Bá»™ lá»c
          </div>

          <div className="mt-4">
            <p className="text-xs font-semibold text-slate-400">Khoáº£ng giÃ¡</p>
            <div className="mt-2 space-y-1.5">
              {PRICE_RANGES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setPriceRangeId(r.id);
                    setPage(1);
                  }}
                  className={`block w-full rounded-lg px-3 py-2 text-left text-xs transition ${
                    priceRangeId === r.id
                      ? "bg-rose-600/20 font-semibold text-rose-200"
                      : "text-slate-300 hover:bg-white/5"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 border-t border-slate-800 pt-4">
            <Link
              href="/build-pc"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-xs font-semibold text-slate-100 transition hover:border-rose-500/50"
            >
              <Wrench className="h-3.5 w-3.5 text-rose-400" />
              Má»Ÿ Build PC Studio
            </Link>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="space-y-6">
          {pageItems.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center">
              <p className="text-sm font-semibold text-white">KhÃ´ng tÃ¬m tháº¥y linh kiá»‡n phÃ¹ há»£p</p>
              <p className="mt-1 text-xs text-slate-400">Thá»­ Ä‘á»•i danh má»¥c, khoáº£ng giÃ¡ hoáº·c tá»« khÃ³a tÃ¬m kiáº¿m.</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {pageItems.map((item) => {
                const isAdded = addedSlug === item.slug;
                return (
                  <article
                    key={item.slug}
                    className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/75 p-4 transition hover:border-slate-700"
                  >
                    <Link
                      href={`/products/${item.slug}`}
                      className="group relative aspect-square overflow-hidden rounded-xl bg-slate-950/80 p-3"
                    >
                      <ProductImage
                        src={item.image}
                        category={item.category}
                        alt={`${item.name} (${item.sku})`}
                        className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
                      />
                      {item.promoPrice && (
                        <span className="absolute top-2.5 left-2.5 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          FLASH SALE
                        </span>
                      )}
                    </Link>

                    <div className="mt-3 flex flex-1 flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span className="font-mono">{item.sku}</span>
                          <span>CÃ²n {item.stock}</span>
                        </div>
                        <Link
                          href={`/products/${item.slug}`}
                          className="mt-1 block line-clamp-2 text-sm font-bold text-white hover:text-rose-300"
                        >
                          {item.name}
                        </Link>
                        <p className="mt-1 text-xs text-slate-400">{item.specSummary}</p>
                      </div>

                      <div className="space-y-2.5 border-t border-slate-800/80 pt-3">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-base font-bold tabular-nums text-rose-400">
                            {formatVnd(item.promoPrice ?? item.price)}
                          </span>
                          {item.promoPrice && (
                            <span className="font-mono text-xs tabular-nums text-slate-500 line-through">
                              {formatVnd(item.price)}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => handleAddToCart(item)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-rose-500"
                          >
                            {isAdded ? <Check className="h-3.5 w-3.5" /> : <ShoppingCart className="h-3.5 w-3.5" />}
                            {isAdded ? "ÄÃ£ thÃªm" : "ThÃªm giá»"}
                          </button>
                          <Link
                            href={`/build-pc?slot=${item.category}&sku=${item.index}`}
                            className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-600 hover:text-white"
                          >
                            Build PC
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 disabled:opacity-40"
              >
                TrÆ°á»›c
              </button>
              <span className="px-3 font-mono text-xs tabular-nums text-slate-300">
                Trang {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 disabled:opacity-40"
              >
                Sau
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}