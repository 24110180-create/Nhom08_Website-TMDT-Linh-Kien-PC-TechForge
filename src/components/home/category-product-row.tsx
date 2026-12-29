"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Truck } from "lucide-react";
import type { CategoryCode } from "@/generated/prisma/client";
import { CATEGORY_VISUALS, CategoryIcon } from "@/components/home/category-visuals";
import { ProductCard } from "@/components/store/product-card";
import type { PublicProductDTO } from "@/lib/catalog";

interface CategoryProductRowProps {
  id: string;
  categoryCode: CategoryCode;
  title: string;
  products: PublicProductDTO[];
}

export function CategoryProductRow({
  id,
  categoryCode,
  title,
  products,
}: CategoryProductRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [selectedBrand, setSelectedBrand] = useState<string>("ALL");

  const brands = useMemo(
    () => Array.from(new Set(products.map((p) => p.brand))).sort(),
    [products],
  );

  const visibleProducts = useMemo(
    () =>
      selectedBrand === "ALL"
        ? products
        : products.filter((p) => p.brand === selectedBrand),
    [products, selectedBrand],
  );

  function scrollTrack(dir: "left" | "right") {
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.8));
    el.scrollBy({ left: dir === "right" ? step : -step, behavior: "smooth" });
  }

  if (products.length === 0) return null;

  const visual = CATEGORY_VISUALS[categoryCode];

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={`scroll-mt-24 overflow-hidden rounded-2xl border border-[#E2E8F0] border-t-[3px] ${visual.topAccent} bg-white p-3.5 shadow-xs sm:p-5`}
    >
      {/* Header Row — GearVN / Hoàng Hà PC style */}
      <div className="flex flex-col gap-2.5 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${visual.iconBg} ${visual.iconText} ${visual.ring}`}
          >
            <CategoryIcon code={categoryCode} className="h-4 w-4" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id={`${id}-heading`}
                className="text-base font-extrabold tracking-tight text-[#0F172A] sm:text-lg"
              >
                {title}
              </h2>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${visual.countBadge}`}
              >
                {products.length} SP
              </span>
            </div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#475569]">
              <span>{visual.subtitle}</span>
              <span className="text-slate-300">•</span>
              <span className="inline-flex items-center gap-1">
                <Truck className="h-3 w-3 text-[#E11D48]" />
                Giao toàn quốc
              </span>
            </p>
          </div>
        </div>

        {/* Brand Pills + View All */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {brands.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setSelectedBrand("ALL")}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  selectedBrand === "ALL"
                    ? "border-[#E11D48] bg-[#E11D48] text-white"
                    : "border-slate-200 bg-[#F8FAFC] text-[#475569] hover:border-rose-300"
                }`}
              >
                Tất cả
              </button>
              {brands.map((brand) => (
                <button
                  key={brand}
                  type="button"
                  onClick={() => setSelectedBrand((prev) => (prev === brand ? "ALL" : brand))}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                    selectedBrand === brand
                      ? "border-[#E11D48] bg-[#E11D48] text-white"
                      : "border-slate-200 bg-[#F8FAFC] text-[#475569] hover:border-rose-300"
                  }`}
                >
                  {brand}
                </button>
              ))}
            </>
          )}
          <Link
            href={`/products?category=${categoryCode}`}
            className="ml-1 shrink-0 text-xs font-bold text-blue-600 hover:text-[#E11D48] hover:underline"
          >
            Xem tất cả &gt;
          </Link>
        </div>
      </div>

      {/* Horizontal Carousel Track */}
      <div className="relative mt-3.5">
        <button
          type="button"
          onClick={() => scrollTrack("left")}
          aria-label={`Trượt trái danh mục ${title}`}
          className="absolute top-1/2 -left-2.5 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-[#0F172A] shadow-md transition-all hover:border-rose-400 hover:text-[#E11D48] md:flex"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div
          ref={scrollerRef}
          className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:thin] sm:gap-3.5"
        >
          {visibleProducts.map((product) => (
            <div
              key={product.id}
              className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23.5%] xl:w-[19.1%]"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => scrollTrack("right")}
          aria-label={`Trượt phải danh mục ${title}`}
          className="absolute top-1/2 -right-2.5 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-[#0F172A] shadow-md transition-all hover:border-rose-400 hover:text-[#E11D48] md:flex"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </section>
  );
}
