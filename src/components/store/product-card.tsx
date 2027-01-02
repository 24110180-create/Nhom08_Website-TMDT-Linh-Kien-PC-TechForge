import Link from "next/link";
import { Flame, Star, Truck } from "lucide-react";
import { CopyableCode } from "@/components/shared/copyable-code";
import { ProductImage } from "@/components/shared/product-image";
import { ProductCardActions } from "@/components/store/product-card-actions";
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

        {/* Discount badge top-left (GearVN soft rose pill style) */}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {discountPct > 0 && (
            <span className="rounded-md bg-rose-50/95 px-2 py-0.5 text-[10.5px] font-semibold leading-tight text-[#E11D48] shadow-2xs ring-1 ring-rose-200/90 tabular-nums">
              Giảm {discountPct}%
            </span>
          )}
          {product.flashSale && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold leading-tight text-slate-950 shadow-xs">
              <Flame className="h-2.5 w-2.5" />
              FLASH
            </span>
          )}
        </div>

        {/* Express delivery / Stock pill bottom-left */}
        {inStock ? (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-rose-600/95 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white shadow-xs">
            <Truck className="h-2.5 w-2.5" />
            {lowStock ? `Còn ${product.stock}` : "Sẵn hàng"}
          </span>
        ) : (
          <span className="absolute bottom-2 left-2 rounded-full bg-slate-900/85 px-2 py-0.5 text-[9px] font-bold text-slate-100">
            Tạm hết
          </span>
        )}
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col p-2.5 sm:p-3">
        <div className="flex items-center justify-between gap-1 text-[10px] text-[#475569]">
          <span className="truncate font-mono font-bold uppercase tracking-wide text-slate-600">
            {product.brand}
          </span>
          {product.reviewCount > 0 && (
            <span className="inline-flex shrink-0 items-center gap-0.5 font-mono text-[10px] font-semibold text-amber-600">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {product.ratingAvg.toFixed(1)}
            </span>
          )}
        </div>
        <div className="mt-0.5 min-w-0">
          <CopyableCode code={product.sku} variant="sku" stopLinkNavigation className="text-[10px] font-normal text-slate-400" />
        </div>

        <Link href={`/products/${product.slug}`} className="mt-1 block">
          <h3 className="line-clamp-2 min-h-[2.25rem] text-xs font-semibold leading-snug tracking-[-0.01em] text-[#0F172A] transition-colors group-hover:text-[#E11D48] sm:min-h-[2.5rem] sm:text-[13px]">
            {product.name}
          </h3>
        </Link>

        {/* 3–4 Spec Highlights (GearVN clean sans gray box) */}
        {specChips.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1 rounded-lg bg-[#F1F5F9] px-2 py-1.5">
            {specChips.map((chip) => (
              <span
                key={chip}
                className="rounded bg-white/85 px-1.5 py-0.5 text-[10px] font-normal text-[#475569] sm:text-[10.5px]"
              >
                {chip}
              </span>
            ))}
          </div>
        )}

        {/* Flash Sale Progress */}
        {showFlashProgress && (
          <div className="mt-2 space-y-1">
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

        {/* Price + Direct Buy Now / Add / Build PC */}
        <div className="mt-auto pt-2.5">
          {product.originalPrice > effectivePrice && (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-normal tabular-nums text-slate-400 line-through sm:text-[11.5px]">
                {formatVnd(product.originalPrice)}
              </span>
              {discountPct > 0 && (
                <span className="rounded border border-rose-200 bg-rose-50 px-1 py-0.5 text-[9.5px] font-semibold leading-none tabular-nums text-[#E11D48]">
                  -{discountPct}%
                </span>
              )}
            </div>
          )}
          <p className="mt-0.5 text-[15px] font-bold tracking-[-0.02em] tabular-nums text-[#E11D48] sm:text-[17px]">
            {formatVnd(effectivePrice)}
          </p>

          <ProductCardActions
            productId={product.id}
            productName={product.name}
            productSlug={product.slug}
            outOfStock={!inStock}
          />
        </div>
      </div>
    </article>
  );
}
