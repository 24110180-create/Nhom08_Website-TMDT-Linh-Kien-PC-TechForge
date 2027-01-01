"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Cpu,
  RotateCcw,
  Share2,
  ShoppingCart,
  Trash2,
  Wrench,
} from "lucide-react";
import { ProductImage } from "@/components/shared/product-image";
import type { CatalogItem } from "@/components/store/products-catalog";

export const BUILD_SLOTS = [
  { key: "CPU", label: "Vi xử lý (CPU)", defaultTdp: 125 },
  { key: "MAINBOARD", label: "Bo mạch chủ (Mainboard)", defaultTdp: 45 },
  { key: "RAM", label: "Bộ nhớ (RAM)", defaultTdp: 15 },
  { key: "VGA", label: "Card đồ họa (VGA)", defaultTdp: 280 },
  { key: "SSD", label: "Ổ cứng (SSD NVMe)", defaultTdp: 10 },
  { key: "PSU", label: "Nguồn (PSU)", defaultTdp: 0 },
  { key: "CASE", label: "Vỏ máy (Case)", defaultTdp: 0 },
  { key: "COOLER", label: "Tản nhiệt (Cooler)", defaultTdp: 18 },
] as const;

export type BuildSlotKey = (typeof BUILD_SLOTS)[number]["key"];
export type BuildSelection = Partial<Record<BuildSlotKey, string>>;

interface BuildPcStudioProps {
  items: CatalogItem[];
  initialSlot?: string;
  initialSkuIndex?: number;
  initialShareCode?: string;
}

function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amount)}₫`;
}

function estimatePsuWatts(slug?: string): number {
  if (!slug) return 0;
  const match = slug.match(/(\d+)$/);
  const idx = match ? Number(match[1]) : 1;
  return 650 + (idx % 4) * 100;
}

function buildInitialSelection(
  items: CatalogItem[],
  initialSlot?: string,
  initialSkuIndex?: number
): BuildSelection {
  const base: BuildSelection = {};
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem("techforge_build_pc");
      if (raw) {
        const parsed = JSON.parse(raw) as BuildSelection;
        for (const slot of BUILD_SLOTS) {
          const slug = parsed[slot.key];
          if (slug && items.some((i) => i.slug === slug)) {
            base[slot.key] = slug;
          }
        }
      }
    } catch {
      // Bỏ qua lỗi storage
    }
  }

  const slotKey = initialSlot?.toUpperCase() as BuildSlotKey | undefined;
  if (slotKey && BUILD_SLOTS.some((s) => s.key === slotKey) && initialSkuIndex) {
    const matched = items.find(
      (i) => i.category === slotKey && i.index === initialSkuIndex
    );
    if (matched) {
      base[slotKey] = matched.slug;
    }
  }
  return base;
}

export function BuildPcStudio({
  items,
  initialSlot,
  initialSkuIndex,
  initialShareCode,
}: BuildPcStudioProps) {
  const [selection, setSelection] = useState<BuildSelection>(() =>
    buildInitialSelection(items, initialSlot, initialSkuIndex)
  );
  const [activeSlot, setActiveSlot] = useState<BuildSlotKey>(() => {
    const slotKey = initialSlot?.toUpperCase() as BuildSlotKey | undefined;
    return slotKey && BUILD_SLOTS.some((s) => s.key === slotKey)
      ? slotKey
      : "CPU";
  });
  const [shareCode, setShareCode] = useState<string | null>(initialShareCode ?? null);
  const [copied, setCopied] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);

  const bySlug = useMemo(() => {
    const map = new Map<string, CatalogItem>();
    for (const item of items) map.set(item.slug, item);
    return map;
  }, [items]);

  const candidates = useMemo(
    () => items.filter((item) => item.category === activeSlot),
    [items, activeSlot]
  );

  const selectedList = useMemo(
    () =>
      BUILD_SLOTS.map((slot) => ({
        slot,
        item: selection[slot.key] ? bySlug.get(selection[slot.key]!) : undefined,
      })),
    [selection, bySlug]
  );

  const totalPrice = useMemo(
    () =>
      selectedList.reduce(
        (sum, entry) => sum + (entry.item ? entry.item.promoPrice ?? entry.item.price : 0),
        0
      ),
    [selectedList]
  );

  const estimatedTdp = useMemo(
    () =>
      selectedList.reduce(
        (sum, entry) => sum + (entry.item ? entry.slot.defaultTdp : 0),
        0
      ),
    [selectedList]
  );

  const psuItem = selection.PSU ? bySlug.get(selection.PSU) : undefined;
  const psuWatts = psuItem ? estimatePsuWatts(psuItem.slug) : 0;
  const recommendedWatts = Math.max(450, Math.ceil((estimatedTdp * 1.35) / 50) * 50);

  const compatWarnings = useMemo(() => {
    const warnings: string[] = [];
    const cpu = selection.CPU ? bySlug.get(selection.CPU) : undefined;
    const mobo = selection.MAINBOARD ? bySlug.get(selection.MAINBOARD) : undefined;
    if (cpu && mobo && cpu.brand.includes("AMD") !== mobo.brand.includes("AMD")) {
      warnings.push(
        `Khác nền tảng hãng: ${cpu.brand} đi cùng ${mobo.brand} — kiểm tra lại socket trước khi chốt.`
      );
    }
    if (psuItem && estimatedTdp > 0 && psuWatts < recommendedWatts) {
      warnings.push(
        `Công suất nguồn ước tính ${psuWatts}W thấp hơn mức khuyến nghị ${recommendedWatts}W (TDP ~${estimatedTdp}W).`
      );
    }
    return warnings;
  }, [selection, bySlug, psuItem, estimatedTdp, psuWatts, recommendedWatts]);

  function persistSelection(next: BuildSelection) {
    setSelection(next);
    try {
      window.localStorage.setItem("techforge_build_pc", JSON.stringify(next));
    } catch {
      // Bỏ qua lỗi storage
    }
  }

  function handleSelectItem(slotKey: BuildSlotKey, slug: string) {
    persistSelection({ ...selection, [slotKey]: slug });
  }

  function handleClearSlot(slotKey: BuildSlotKey) {
    const next = { ...selection };
    delete next[slotKey];
    persistSelection(next);
  }

  function handleResetAll() {
    persistSelection({});
    setShareCode(null);
  }

  function handleShareBuild() {
    const compact = BUILD_SLOTS.map((s) => selection[s.key] ?? "-").join("~");
    const code = `TF-${BufferSafeEncode(compact).slice(0, 10)}`;
    try {
      window.localStorage.setItem(`techforge_share_${code}`, JSON.stringify(selection));
    } catch {
      // Bỏ qua lỗi storage
    }
    setShareCode(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  function handleAddBuildToCart() {
    const chosen = selectedList.filter((e): e is { slot: (typeof BUILD_SLOTS)[number]; item: CatalogItem } =>
      Boolean(e.item)
    );
    if (chosen.length === 0) return;

    try {
      const raw = window.localStorage.getItem("techforge_cart");
      const current = raw ? (JSON.parse(raw) as Array<{ slug: string; qty: number }>) : [];
      for (const { item } of chosen) {
        const existing = current.find((x) => x.slug === item.slug);
        if (existing) {
          existing.qty += 1;
        } else {
          current.push({ slug: item.slug, qty: 1 });
        }
      }
      window.localStorage.setItem("techforge_cart", JSON.stringify(current));
      setAddedToCart(true);
      window.setTimeout(() => setAddedToCart(false), 2000);
    } catch {
      // Bỏ qua lỗi storage
    }
  }

  const filledCount = selectedList.filter((e) => Boolean(e.item)).length;

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 px-3 py-6 sm:px-5 lg:px-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/85 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-rose-400">
            Compatibility Studio · 8 Slots
          </p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold tracking-tight text-white">
            <Wrench className="h-6 w-6 text-rose-500" />
            Build PC Studio
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Đã chọn <span className="font-semibold text-white">{filledCount} / {BUILD_SLOTS.length}</span> linh kiện · Tự động lưu cấu hình trên trình duyệt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleShareBuild}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/75 px-3.5 py-2 text-xs font-semibold text-slate-100 hover:border-rose-500/60"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4 text-rose-400" />}
            {copied ? "Đã tạo mã chia sẻ" : "Tạo mã chia sẻ"}
          </button>
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2 text-xs font-semibold text-slate-400 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
            Làm mới
          </button>
        </div>
      </div>

      {shareCode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          <span>
            Mã cấu hình: <strong className="font-mono">{shareCode}</strong>
          </span>
          <Link
            href={`/build-pc/${shareCode}`}
            className="font-semibold underline underline-offset-2 hover:text-white"
          >
            Mở trang chia sẻ cấu hình →
          </Link>
        </div>
      )}

      {compatWarnings.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
          {compatWarnings.map((warn) => (
            <p key={warn} className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>{warn}</span>
            </p>
          ))}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_340px]">
        {/* Cột 1: 8 Khe linh kiện */}
        <section className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            1. Danh sách 8 khe linh kiện
          </h2>
          {selectedList.map(({ slot, item }) => {
            const isActive = activeSlot === slot.key;
            return (
              <div
                key={slot.key}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition ${
                  isActive
                    ? "border-rose-500 bg-rose-500/10"
                    : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveSlot(slot.key)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 p-1.5">
                    {item ? (
                      <ProductImage
                        src={item.image}
                        category={item.category}
                        alt={item.name}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <Cpu className="h-5 w-5 text-slate-600" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-rose-300">{slot.label}</p>
                    {item ? (
                      <>
                        <p className="truncate text-xs font-bold text-white">{item.name}</p>
                        <p className="font-mono text-[11px] tabular-nums text-slate-300">
                          {formatVnd(item.promoPrice ?? item.price)}
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-slate-500">Chưa chọn — bấm để chọn linh kiện</p>
                    )}
                  </div>
                </button>
                {item && (
                  <button
                    type="button"
                    onClick={() => handleClearSlot(slot.key)}
                    aria-label={`Xóa ${slot.label}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })}
        </section>

        {/* Cột 2: Kho linh kiện theo khe đang chọn */}
        <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              2. Chọn {activeSlot}
            </h2>
            <span className="font-mono text-[11px] text-slate-400">{candidates.length} SKU</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {candidates.map((item) => {
              const isSelected = selection[activeSlot] === item.slug;
              return (
                <div
                  key={item.slug}
                  className={`flex flex-col justify-between rounded-xl border p-3 transition ${
                    isSelected
                      ? "border-emerald-500/70 bg-emerald-500/10"
                      : "border-slate-800 bg-slate-950/65 hover:border-slate-700"
                  }`}
                >
                  <div>
                    <div className="aspect-[4/3] rounded-lg bg-slate-900/90 p-2">
                      <ProductImage
                        src={item.image}
                        category={item.category}
                        alt={item.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs font-bold text-white">{item.name}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">{item.specSummary}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-800 pt-2.5">
                    <span className="font-mono text-xs font-bold tabular-nums text-rose-400">
                      {formatVnd(item.promoPrice ?? item.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectItem(activeSlot, item.slug)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        isSelected
                          ? "bg-emerald-600 text-white"
                          : "bg-rose-600 text-white hover:bg-rose-500"
                      }`}
                    >
                      {isSelected && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {isSelected ? "Đã chọn" : "Chọn"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Cột 3: Tóm tắt cấu hình & Công suất */}
        <aside className="h-fit space-y-4 rounded-2xl border border-slate-800 bg-slate-900/85 p-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            3. Tóm tắt cấu hình
          </h2>

          <dl className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-slate-400">TDP ước lượng</dt>
              <dd className="font-mono font-semibold tabular-nums text-white">{estimatedTdp}W</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-400">PSU khuyến nghị</dt>
              <dd className="font-mono font-semibold tabular-nums text-emerald-400">
                {recommendedWatts}W
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-slate-800 pt-3">
              <dt className="font-semibold text-slate-200">Tạm tính</dt>
              <dd className="font-mono text-xl font-bold tabular-nums text-rose-400">
                {formatVnd(totalPrice)}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            disabled={filledCount === 0}
            onClick={handleAddBuildToCart}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {addedToCart ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
            {addedToCart ? "Đã thêm cấu hình vào giỏ" : "Thêm toàn bộ vào giỏ hàng"}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/cart"
              className="rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-center text-xs font-semibold text-slate-200 hover:border-slate-600"
            >
              Xem giỏ hàng
            </Link>
            <Link
              href="/checkout"
              className="rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-center text-xs font-semibold text-slate-200 hover:border-slate-600"
            >
              Thanh toán
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

function BufferSafeEncode(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).toUpperCase();
}