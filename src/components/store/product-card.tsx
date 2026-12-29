import Link from "next/link";
import { Flame, Star, Wrench } from "lucide-react";
import { ProductImage } from "@/components/shared/product-image";
import type { PublicProductDTO } from "@/lib/catalog";
import { extractSpecHighlights } from "@/lib/compatibility";
import { formatVnd } from "@/lib/security";
import { calcDiscountPercent } from "@/lib/specs-display";

interface ProductCardProps {
  product: PublicProductDTO;
  showFlashProgress?: {
    soldCount: number;
    stockLimit: number;
  };
  priority?: boolean;
}

export function ProductCard({
  product,
  showFlashProgress,
  priority = false,
}: ProductCardProps) {
  const effectivePrice = product.flashSale ? product.flashSale.salePrice : product.price;
  const discountPct = calcDiscountPercent(effectivePrice, product.originalPrice);
  const specChips = extractSpecHighlights(product.category.code, product.specs).slice(0, 4);
  const inStock = product.stock > 0;
  const lowStock = product.stock > 0 && product.stock <= 5;
  const soldPct = showFlashProgress
    ? Math.min(100, Math.round((showFlashProgress.soldCount / Math.max(1, showFlashProgress.stockLimit)) * 100))
    : 0;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white transition-all duration-200 hover:border-rose-500/60 hover:shadow-lg hover:shadow-rose-500/10">
      {/* Thumbnail */}
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-[4/3] overflow-hidden bg-[#F8FAFC]"
      >
        <ProductImage
          src={product.imageUrl}
          alt={`${product.name} - ${product.brand} chính hãng`}
          categoryCode={product.category.code}
          priority={priority}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Badges top-left */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          {discountPct > 0 && (
            <span className="rounded-md bg-[#E11D48] px-2 py-0.5 font-mono text-[11px] font-bold text-white shadow-xs">
              -{discountPct}%
            </span>
          )}
          {product.flashSale && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-500 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-950 shadow-xs">
              <Flame className="h-3 w-3" />
              FLASH
            </span>
          )}
        </div>

        {/* Stock pill bottom-right */}
        <span
          className={`absolute right-2.5 bottom-2.5 rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm ${!inStock
            ? "bg-slate-900/80 text-slate-200"
            : lowStock
              ? "bg-amber-100/95 text-amber-900 ring-1 ring-amber-300/60"
              : "bg-emerald-50/95 text-emerald-800 ring-1 ring-emerald-200/80"
            }`}
        >
          {!inStock ? "Tạm hết hàng" : lowStock ? `Còn ${product.stock} SP` : "Còn hàng"}
        </span>
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col p-2.5 sm:p-3.5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#475569]">
          <span className="truncate font-mono font-semibold uppercase tracking-wide text-slate-600">
            {product.brand}
          </span>
          {product.reviewCount > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-amber-600">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {product.ratingAvg.toFixed(1)}
              <span className="text-[#475569]">({product.reviewCount})</span>
            </span>
          )}
        </div>

        <Link href={`/products/${product.slug}`} className="mt-1 block sm:mt-1.5">
          <h3 className="line-clamp-2 min-h-[2.25rem] text-xs font-bold leading-snug text-[#0F172A] transition-colors group-hover:text-[#E11D48] sm:min-h-[2.5rem] sm:text-sm">
            {product.name}
          </h3>
        </Link>

        {/* 3–4 Spec Highlights từ JSON specs */}
        {specChips.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {specChips.map((chip) => (
              <span
                key={chip}
                className="rounded-md border border-slate-200/80 bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#475569]"
              >
                {chip}
              </span>
            ))}
          </div>
        )}

        {/* Flash Sale Progress */}
        {showFlashProgress && (
          <div className="mt-3 space-y-1">
            <div className="h-2 w-full overflow-hidden rounded-full bg-rose-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#E11D48] to-amber-500 transition-all duration-500"
                style={{ width: `${Math.max(8, soldPct)}%` }}
              />
            </div>
            <div className="flex items-center justify-between font-mono text-[10px] text-[#475569]">
              <span>Đã bán {showFlashProgress.soldCount}/{showFlashProgress.stockLimit}</span>
              <span className="font-bold text-[#E11D48]">{soldPct}%</span>
            </div>
          </div>
        )}

        {/* Price + Actions */}
        <div className="mt-auto pt-2.5 sm:pt-3">
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="font-mono text-sm font-extrabold tabular-nums text-[#E11D48] sm:text-base">
              {formatVnd(effectivePrice)}
            </span>
            {product.originalPrice > effectivePrice && (
              <span className="font-mono text-[10px] tabular-nums text-slate-400 line-through sm:text-[11px]">
                {formatVnd(product.originalPrice)}
              </span>
            )}
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 sm:mt-3 sm:gap-2">
            <Link
              href={`/products/${product.slug}`}
              className="flex-1 rounded-lg bg-slate-900 px-2 py-1.5 text-center text-[11px] font-bold text-white transition-all hover:bg-[#E11D48] active:scale-95 sm:px-3 sm:py-2 sm:text-xs"
            >
              Chi tiết
            </Link>
            <Link
              href={`/build-pc?add=${product.slug}`}
              title="Đưa vào cấu hình Build PC"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] transition-all hover:border-rose-500/60 hover:bg-rose-50 hover:text-[#E11D48] active:scale-95"
            >
              <Wrench className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
