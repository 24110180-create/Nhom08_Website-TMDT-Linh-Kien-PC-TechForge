"use client";

import React, { useMemo, useState } from "react";
import { Filter, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { ProductCard } from "@/components/store/product-card";
import { formatVnd } from "@/lib/format";

export interface CatalogProductView {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  description: string | null;
  imageUrl: string | null;
  salePrice: number;
  stockQty: number;
  ratingAvg: number;
  reviewCount: number;
  categoryCode: string;
  categoryName: string;
  socket: string | null;
  ramType: string | null;
}

interface ProductsCatalogProps {
  initialProducts: CatalogProductView[];
  initialCategory?: string;
  initialQuery?: string;
}

const CATEGORY_OPTIONS = [
  "ALL",
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
];

export function ProductsCatalog({
  initialProducts,
  initialCategory = "ALL",
  initialQuery = "",
}: ProductsCatalogProps) {
  const maxCatalogPrice = useMemo(() => {
    const maxVal = initialProducts.reduce((m, p) => Math.max(m, p.salePrice), 35_000_000);
    return Math.ceil(maxVal / 1_000_000) * 1_000_000;
  }, [initialProducts]);

  const [category, setCategory] = useState(
    CATEGORY_OPTIONS.includes(initialCategory.toUpperCase())
      ? initialCategory.toUpperCase()
      : "ALL",
  );
  const [brand, setBrand] = useState("ALL");
  const [socket, setSocket] = useState("ALL");
  const [ramType, setRamType] = useState("ALL");
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState("popular");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, maxCatalogPrice]);

  const availableBrands = useMemo(
    () =>
      Array.from(new Set(initialProducts.map((p) => p.brand))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [initialProducts],
  );

  const availableSockets = useMemo(
    () =>
      Array.from(
        new Set(initialProducts.map((p) => p.socket).filter((s): s is string => Boolean(s))),
      ).sort(),
    [initialProducts],
  );

  const availableRamTypes = useMemo(
    () =>
      Array.from(
        new Set(initialProducts.map((p) => p.ramType).filter((r): r is string => Boolean(r))),
      ).sort(),
    [initialProducts],
  );

  const resetFilters = () => {
    setCategory("ALL");
    setBrand("ALL");
    setSocket("ALL");
    setRamType("ALL");
    setQuery("");
    setSort("popular");
    setPriceRange([0, maxCatalogPrice]);
  };

  const filteredProducts = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    const list = initialProducts.filter((p) => {
      if (category !== "ALL" && p.categoryCode !== category) return false;
      if (brand !== "ALL" && p.brand !== brand) return false;
      if (socket !== "ALL" && p.socket !== socket) return false;
      if (ramType !== "ALL" && p.ramType !== ramType) return false;
      if (p.salePrice < priceRange[0] || p.salePrice > priceRange[1]) return false;
      if (qLower) {
        const hay = `${p.name} ${p.brand} ${p.sku} ${p.categoryCode} ${p.socket ?? ""} ${p.ramType ?? ""}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sort === "price_asc") return a.salePrice - b.salePrice;
      if (sort === "price_desc") return b.salePrice - a.salePrice;
      if (sort === "rating") return b.ratingAvg - a.ratingAvg;
      return b.reviewCount - a.reviewCount;
    });
  }, [initialProducts, category, brand, socket, ramType, priceRange, query, sort]);

  const filterControls = (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-wider text-slate-400">
          Danh mục linh kiện
        </Label>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_OPTIONS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition ${
                category === cat
                  ? "border-cyan-400 bg-cyan-500/20 font-semibold text-cyan-200"
                  : "border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700 hover:text-slate-200"
              }`}
            >
              {cat === "ALL" ? "Tất cả" : cat}
            </button>
          ))}
        </div>
      </div>

      <Separator className="bg-slate-800" />

      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs">
          <Label className="uppercase tracking-wider text-slate-400">
            Khoảng giá
          </Label>
          <span className="font-mono text-cyan-300">
            {formatVnd(priceRange[0])} – {formatVnd(priceRange[1])}
          </span>
        </div>
        <Slider
          min={0}
          max={maxCatalogPrice}
          step={500_000}
          value={priceRange}
          onValueChange={(val) => {
            if (Array.isArray(val) && val.length === 2) {
              setPriceRange([val[0], val[1]]);
            }
          }}
        />
      </div>

      <Separator className="bg-slate-800" />

      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-wider text-slate-400">Hãng sản xuất</Label>
        <Select value={brand} onValueChange={(v) => v && setBrand(v)}>
          <SelectTrigger className="w-full border-slate-800 bg-slate-950">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="border-slate-800 bg-slate-950 text-slate-100">
            <SelectItem value="ALL">Tất cả hãng</SelectItem>
            {availableBrands.map((b) => (
              <SelectItem key={b} value={b}>
                {b}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-wider text-slate-400">Socket CPU/Main</Label>
        <Select value={socket} onValueChange={(v) => v && setSocket(v)}>
          <SelectTrigger className="w-full border-slate-800 bg-slate-950">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="border-slate-800 bg-slate-950 text-slate-100">
            <SelectItem value="ALL">Tất cả Socket</SelectItem>
            {availableSockets.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-wider text-slate-400">Chuẩn RAM</Label>
        <Select value={ramType} onValueChange={(v) => v && setRamType(v)}>
          <SelectTrigger className="w-full border-slate-800 bg-slate-950">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="border-slate-800 bg-slate-950 text-slate-100">
            <SelectItem value="ALL">Tất cả chuẩn RAM</SelectItem>
            {availableRamTypes.map((r) => (
              <SelectItem key={r} value={r}>
                {r}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button
        variant="outline"
        size="sm"
        onClick={resetFilters}
        className="w-full gap-1.5 border-slate-700 bg-slate-950 text-slate-300 hover:text-white"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Đặt lại bộ lọc
      </Button>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Lọc theo tên, SKU, socket, chipset..."
            className="border-slate-800 bg-slate-950 pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="border-cyan-500/30 font-mono text-xs text-cyan-300">
            {filteredProducts.length} / {initialProducts.length} sản phẩm
          </Badge>

          <Select value={sort} onValueChange={(v) => v && setSort(v)}>
            <SelectTrigger className="w-44 border-slate-800 bg-slate-950 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-slate-800 bg-slate-950 text-slate-100">
              <SelectItem value="popular">Phổ biến nhất</SelectItem>
              <SelectItem value="price_asc">Giá: Thấp → Cao</SelectItem>
              <SelectItem value="price_desc">Giá: Cao → Thấp</SelectItem>
              <SelectItem value="rating">Đánh giá cao nhất</SelectItem>
            </SelectContent>
          </Select>

          <Sheet>
            <SheetTrigger
              render={
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-slate-700 bg-slate-950 lg:hidden"
                />
              }
            >
              <SlidersHorizontal className="h-4 w-4 text-cyan-400" />
              Bộ lọc
            </SheetTrigger>
            <SheetContent side="left" className="border-slate-800 bg-slate-950 text-slate-100">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-cyan-400">
                  <Filter className="h-4 w-4" />
                  Bộ lọc linh kiện
                </SheetTitle>
              </SheetHeader>
              <div className="mt-6 overflow-y-auto pr-1">{filterControls}</div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Sidebar + Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="hidden rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 lg:col-span-3 lg:block lg:self-start">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-cyan-400">
            <Filter className="h-4 w-4" />
            Bộ lọc thông số
          </h2>
          {filterControls}
        </aside>

        <div className="lg:col-span-9">
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 py-16 text-center">
              <p className="text-base font-semibold text-slate-200">
                Không tìm thấy linh kiện phù hợp tiêu chí lọc
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Thử mở rộng khoảng giá hoặc đặt lại bộ lọc.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={resetFilters}
                className="mt-4 border-cyan-500/40 text-cyan-300"
              >
                Đặt lại bộ lọc
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
