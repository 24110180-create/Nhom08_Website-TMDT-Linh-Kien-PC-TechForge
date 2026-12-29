"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { ProductCard } from "@/components/store/product-card";
import type {
  CategoryWithCountDTO,
  ProductFacetsDTO,
  PublicProductDTO,
} from "@/lib/catalog";
import { CATEGORY_META } from "@/lib/specs-display";

export interface CatalogFiltersState {
  category: string;
  q: string;
  brand: string;
  socket: string;
  ramType: string;
  capacity: string;
  wattage: string;
  formFactor: string;
  minPrice: string;
  maxPrice: string;
  inStock: boolean;
  sort: string;
  page: number;
}

interface ProductsCatalogProps {
  categories: CategoryWithCountDTO[];
  initialItems: PublicProductDTO[];
  initialFacets: ProductFacetsDTO;
  initialPagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  initialFilters: CatalogFiltersState;
}

const PRICE_PRESETS = [
  { label: "Dưới 3 triệu", min: "", max: "3000000" },
  { label: "3 – 7 triệu", min: "3000000", max: "7000000" },
  { label: "7 – 15 triệu", min: "7000000", max: "15000000" },
  { label: "Trên 15 triệu", min: "15000000", max: "" },
];

export function ProductsCatalog({
  categories,
  initialItems,
  initialFacets,
  initialPagination,
  initialFilters,
}: ProductsCatalogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [filters, setFilters] = useState<CatalogFiltersState>(initialFilters);
  const [items, setItems] = useState<PublicProductDTO[]>(initialItems);
  const [facets, setFacets] = useState<ProductFacetsDTO>(initialFacets);
  const [pagination, setPagination] = useState(initialPagination);
  const [loading, setLoading] = useState(false);

  function buildSearchParams(next: CatalogFiltersState): URLSearchParams {
    const sp = new URLSearchParams();
    if (next.category && next.category !== "ALL") sp.set("category", next.category);
    if (next.q.trim()) sp.set("q", next.q.trim());
    if (next.brand) sp.set("brand", next.brand);
    if (next.socket) sp.set("socket", next.socket);
    if (next.ramType) sp.set("ramType", next.ramType);
    if (next.capacity) sp.set("capacity", next.capacity);
    if (next.wattage) sp.set("wattage", next.wattage);
    if (next.formFactor) sp.set("formFactor", next.formFactor);
    if (next.minPrice) sp.set("minPrice", next.minPrice);
    if (next.maxPrice) sp.set("maxPrice", next.maxPrice);
    if (next.inStock) sp.set("inStock", "true");
    if (next.sort && next.sort !== "featured") sp.set("sort", next.sort);
    if (next.page > 1) sp.set("page", String(next.page));
    return sp;
  }

  async function applyFilters(patch: Partial<CatalogFiltersState>, resetSpecFacets = false) {
    const next: CatalogFiltersState = {
      ...filters,
      ...(resetSpecFacets
        ? { brand: "", socket: "", ramType: "", capacity: "", wattage: "", formFactor: "" }
        : {}),
      ...patch,
      page: patch.page ?? 1,
    };
    setFilters(next);
    const sp = buildSearchParams(next);
    const qs = sp.toString();

    startTransition(() => {
      router.replace(qs ? `/products?${qs}` : "/products", { scroll: false });
    });

    setLoading(true);
    try {
      const apiSp = new URLSearchParams(sp);
      apiSp.set("limit", "16");
      const res = await fetch(`/api/products?${apiSp.toString()}`);
      if (!res.ok) return;
      const json = (await res.json()) as {
        success: boolean;
        data?: {
          items: PublicProductDTO[];
          facets: ProductFacetsDTO;
          pagination: { page: number; limit: number; total: number; totalPages: number };
        };
      };
      if (json.success && json.data) {
        setItems(json.data.items);
        setFacets(json.data.facets);
        setPagination(json.data.pagination);
      }
    } finally {
      setLoading(false);
    }
  }

  function resetAll() {
    void applyFilters({
      category: "ALL",
      q: "",
      brand: "",
      socket: "",
      ramType: "",
      capacity: "",
      wattage: "",
      formFactor: "",
      minPrice: "",
      maxPrice: "",
      inStock: false,
      sort: "featured",
      page: 1,
    });
    setMobileFilterOpen(false);
  }

  const activeChips: Array<{ label: string; clear: () => void }> = [];
  if (filters.category && filters.category !== "ALL") {
    const meta = CATEGORY_META[filters.category as keyof typeof CATEGORY_META];
    activeChips.push({
      label: `Danh mục: ${meta?.shortLabel ?? filters.category}`,
      clear: () => void applyFilters({ category: "ALL" }, true),
    });
  }
  if (filters.q) {
    activeChips.push({ label: `Từ khóa: "${filters.q}"`, clear: () => void applyFilters({ q: "" }) });
  }
  if (filters.brand) {
    activeChips.push({ label: `Hãng: ${filters.brand}`, clear: () => void applyFilters({ brand: "" }) });
  }
  if (filters.socket) {
    activeChips.push({ label: `Socket: ${filters.socket}`, clear: () => void applyFilters({ socket: "" }) });
  }
  if (filters.ramType) {
    activeChips.push({ label: `RAM: ${filters.ramType}`, clear: () => void applyFilters({ ramType: "" }) });
  }
  if (filters.capacity) {
    activeChips.push({ label: `Dung lượng: ${filters.capacity}`, clear: () => void applyFilters({ capacity: "" }) });
  }
  if (filters.wattage) {
    activeChips.push({ label: `Nguồn: ${filters.wattage}W`, clear: () => void applyFilters({ wattage: "" }) });
  }
  if (filters.formFactor) {
    activeChips.push({ label: `Form: ${filters.formFactor}`, clear: () => void applyFilters({ formFactor: "" }) });
  }
  if (filters.minPrice || filters.maxPrice) {
    activeChips.push({
      label: `Giá: ${filters.minPrice || "0"} – ${filters.maxPrice || "∞"} ₫`,
      clear: () => void applyFilters({ minPrice: "", maxPrice: "" }),
    });
  }
  if (filters.inStock) {
    activeChips.push({ label: "Chỉ còn hàng", clear: () => void applyFilters({ inStock: false }) });
  }

  const coreCategories = categories.filter((c) => c.groupType === "CORE_PC");
  const peripheralCategories = categories.filter((c) => c.groupType === "PERIPHERAL");

  const filterPanelContent = (
    <div className="space-y-5">
      {/* Category */}
      <div>
        <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
          Danh mục linh kiện
        </h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => void applyFilters({ category: "ALL" }, true)}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${
              filters.category === "ALL"
                ? "bg-[#E11D48] text-white"
                : "text-[#0F172A] hover:bg-slate-100"
            }`}
          >
            <span>Tất cả linh kiện</span>
            <span className="font-mono text-[10px] opacity-80">
              {categories.reduce((acc, c) => acc + c.productCount, 0)}
            </span>
          </button>
          <p className="px-2 pt-2 text-[10px] font-bold uppercase text-slate-400">8 Linh kiện lõi</p>
          {coreCategories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => void applyFilters({ category: c.code }, true)}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                filters.category === c.code
                  ? "bg-rose-50 font-bold text-[#E11D48] ring-1 ring-rose-200"
                  : "text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]"
              }`}
            >
              <span>{CATEGORY_META[c.code].shortLabel}</span>
              <span className="font-mono text-[10px]">{c.productCount}</span>
            </button>
          ))}
          <p className="px-2 pt-2 text-[10px] font-bold uppercase text-slate-400">3 Ngoại vi</p>
          {peripheralCategories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => void applyFilters({ category: c.code }, true)}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                filters.category === c.code
                  ? "bg-rose-50 font-bold text-[#E11D48] ring-1 ring-rose-200"
                  : "text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]"
              }`}
            >
              <span>{CATEGORY_META[c.code].shortLabel}</span>
              <span className="font-mono text-[10px]">{c.productCount}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Brands */}
      {facets.brands.length > 0 && (
        <div className="border-t border-slate-100 pt-4">
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
            Hãng sản xuất
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {facets.brands.map((brand) => {
              const active = filters.brand === brand;
              return (
                <button
                  key={brand}
                  type="button"
                  onClick={() => void applyFilters({ brand: active ? "" : brand })}
                  className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition-all ${
                    active
                      ? "border-[#E11D48] bg-[#E11D48] text-white"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-rose-300"
                  }`}
                >
                  {brand}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Socket */}
      {facets.sockets.length > 0 && (
        <div className="border-t border-slate-100 pt-4">
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
            Socket
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {facets.sockets.map((socket) => {
              const active = filters.socket === socket;
              return (
                <button
                  key={socket}
                  type="button"
                  onClick={() => void applyFilters({ socket: active ? "" : socket })}
                  className={`rounded-lg border px-2 py-1 font-mono text-[11px] font-semibold transition-all ${
                    active
                      ? "border-[#E11D48] bg-[#E11D48] text-white"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-rose-300"
                  }`}
                >
                  {socket}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* RAM Type */}
      {facets.ramTypes.length > 0 && (
        <div className="border-t border-slate-100 pt-4">
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
            Chuẩn RAM
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {facets.ramTypes.map((rt) => {
              const active = filters.ramType === rt;
              return (
                <button
                  key={rt}
                  type="button"
                  onClick={() => void applyFilters({ ramType: active ? "" : rt })}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition-all ${
                    active
                      ? "border-[#E11D48] bg-[#E11D48] text-white"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-rose-300"
                  }`}
                >
                  {rt}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Capacity */}
      {facets.capacities.length > 0 && (
        <div className="border-t border-slate-100 pt-4">
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
            Dung lượng
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {facets.capacities.map((cap) => {
              const active = filters.capacity === cap;
              return (
                <button
                  key={cap}
                  type="button"
                  onClick={() => void applyFilters({ capacity: active ? "" : cap })}
                  className={`rounded-lg border px-2 py-1 font-mono text-[11px] font-semibold transition-all ${
                    active
                      ? "border-[#E11D48] bg-[#E11D48] text-white"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-rose-300"
                  }`}
                >
                  {cap}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PSU Wattage */}
      {facets.wattages.length > 0 && (
        <div className="border-t border-slate-100 pt-4">
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
            Công suất nguồn (W)
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {facets.wattages.map((w) => {
              const active = filters.wattage === String(w);
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => void applyFilters({ wattage: active ? "" : String(w) })}
                  className={`rounded-lg border px-2 py-1 font-mono text-[11px] font-semibold transition-all ${
                    active
                      ? "border-[#E11D48] bg-[#E11D48] text-white"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-rose-300"
                  }`}
                >
                  {w}W
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Form Factor */}
      {facets.formFactors.length > 0 && (
        <div className="border-t border-slate-100 pt-4">
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
            Form Factor
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {facets.formFactors.map((ff) => {
              const active = filters.formFactor === ff;
              return (
                <button
                  key={ff}
                  type="button"
                  onClick={() => void applyFilters({ formFactor: active ? "" : ff })}
                  className={`rounded-lg border px-2 py-1 font-mono text-[11px] font-semibold transition-all ${
                    active
                      ? "border-[#E11D48] bg-[#E11D48] text-white"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-rose-300"
                  }`}
                >
                  {ff}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Price Range */}
      <div className="border-t border-slate-100 pt-4">
        <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
          Khoảng giá
        </h3>
        <div className="grid grid-cols-2 gap-1.5">
          {PRICE_PRESETS.map((preset) => {
            const active = filters.minPrice === preset.min && filters.maxPrice === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  void applyFilters({
                    minPrice: active ? "" : preset.min,
                    maxPrice: active ? "" : preset.max,
                  })
                }
                className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-all ${
                  active
                    ? "border-[#E11D48] bg-[#E11D48] text-white"
                    : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-rose-300"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0F172A]">
          <input
            type="checkbox"
            checked={filters.inStock}
            onChange={(e) => void applyFilters({ inStock: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 accent-[#E11D48]"
          />
          Chỉ hiển thị sản phẩm còn hàng
        </label>
      </div>

      <button
        type="button"
        onClick={resetAll}
        className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#475569] transition-colors hover:border-rose-300 hover:text-[#E11D48]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Đặt lại bộ lọc
      </button>
    </div>
  );

  const busy = loading || isPending;

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
          {filterPanelContent}
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1 space-y-4">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0F172A] lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#E11D48]" />
              Bộ lọc
              {activeChips.length > 0 && (
                <span className="rounded-full bg-[#E11D48] px-1.5 py-0.5 font-mono text-[10px] text-white">
                  {activeChips.length}
                </span>
              )}
            </button>
            <p className="text-xs text-[#475569]">
              Tìm thấy{" "}
              <span className="font-mono font-extrabold tabular-nums text-[#0F172A]">
                {pagination.total}
              </span>{" "}
              linh kiện
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs font-medium text-[#475569]">
              Sắp xếp:
            </label>
            <select
              id="sort-select"
              value={filters.sort}
              onChange={(e) => void applyFilters({ sort: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] focus:border-[#E11D48] focus:outline-none"
            >
              <option value="featured">Nổi bật nhất</option>
              <option value="price_asc">Giá: Thấp → Cao</option>
              <option value="price_desc">Giá: Cao → Thấp</option>
              <option value="discount">Giảm giá sâu nhất</option>
              <option value="rating">Đánh giá cao nhất</option>
              <option value="newest">Mới nhất</option>
            </select>
          </div>
        </div>

        {/* Active Chips */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {activeChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-[#E11D48] transition-colors hover:bg-rose-100"
              >
                {chip.label}
                <X className="h-3 w-3" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetAll}
              className="text-[11px] font-bold text-[#475569] underline hover:text-[#E11D48]"
            >
              Xóa tất cả
            </button>
          </div>
        )}

        {/* Grid */}
        {busy ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-[340px] animate-pulse rounded-xl border border-[#E2E8F0] bg-white" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center">
            <p className="text-base font-extrabold text-[#0F172A]">
              Không tìm thấy linh kiện phù hợp bộ lọc
            </p>
            <p className="mt-1 text-xs text-[#475569]">
              Hãy thử nới lỏng tiêu chí Socket, chuẩn RAM hoặc khoảng giá.
            </p>
            <button
              type="button"
              onClick={resetAll}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-bold text-white hover:bg-[#BE123C]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Xóa toàn bộ bộ lọc
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <nav
            aria-label="Phân trang danh sách sản phẩm"
            className="flex items-center justify-center gap-2 pt-4"
          >
            <button
              type="button"
              disabled={pagination.page <= 1 || busy}
              onClick={() => void applyFilters({ page: pagination.page - 1 })}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-bold text-[#0F172A] disabled:opacity-40 hover:border-rose-400"
            >
              <ChevronLeft className="h-4 w-4" />
              Trước
            </button>
            <span className="px-3 font-mono text-xs font-bold text-[#475569]">
              Trang {pagination.page} / {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages || busy}
              onClick={() => void applyFilters({ page: pagination.page + 1 })}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-bold text-[#0F172A] disabled:opacity-40 hover:border-rose-400"
            >
              Sau
              <ChevronRight className="h-4 w-4" />
            </button>
          </nav>
        )}
      </div>

      {/* Mobile Slide-Over Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Đóng bộ lọc"
            onClick={() => setMobileFilterOpen(false)}
            className="flex-1 bg-slate-950/60 backdrop-blur-xs"
          />
          <div className="flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <span className="text-sm font-extrabold text-[#0F172A]">Bộ lọc linh kiện</span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Đóng"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">{filterPanelContent}</div>
            <div className="border-t border-slate-100 p-3">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-full rounded-lg bg-[#E11D48] py-2.5 text-xs font-bold text-white"
              >
                Xem {pagination.total} sản phẩm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
