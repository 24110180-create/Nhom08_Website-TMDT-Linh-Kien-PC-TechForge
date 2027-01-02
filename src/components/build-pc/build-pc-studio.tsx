"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Copy,
  FileDown,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import type { CategoryCode } from "@/generated/prisma/client";
import { CopyableCode } from "@/components/shared/copyable-code";
import { ProductImage } from "@/components/shared/product-image";
import type { PublicProductDTO } from "@/lib/catalog";
import {
  CORE_PC_SLOTS,
  PERIPHERAL_SLOTS,
  evaluatePcBuild,
  extractSpecHighlights,
  isCandidateCompatible,
  type ProductSpecsJson,
} from "@/lib/compatibility";
import { formatVnd } from "@/lib/security";
import { CATEGORY_META } from "@/lib/specs-display";

const DRAFT_STORAGE_KEY = "tf_pc_build_draft_v1";

interface SelectedSlotItem {
  product: PublicProductDTO;
  quantity: number;
}

interface PresetDTO {
  id: string;
  name: string;
  tagline: string;
  targetBudgetLabel: string;
  badge: string;
  totalPrice: number;
  estimatedTdp: number;
  isCompatible: boolean;
  items: Array<{
    slotCode: CategoryCode;
    quantity: number;
    product: {
      id: string;
      sku: string;
      name: string;
      slug: string;
      brand: string;
      price: number;
      originalPrice: number;
      stock: number;
      imageUrl: string;
      specs: ProductSpecsJson;
      categoryCode: CategoryCode;
      categoryName: string;
    };
  }>;
}

interface BuildPcStudioProps {
  allProducts: PublicProductDTO[];
  initialBuildName?: string;
  initialShareCode?: string;
  initialSelected?: Partial<Record<CategoryCode, { product: PublicProductDTO; quantity: number }>>;
  initialAddProduct?: PublicProductDTO | null;
}

export function BuildPcStudio({
  allProducts,
  initialBuildName,
  initialShareCode,
  initialSelected,
  initialAddProduct,
}: BuildPcStudioProps) {
  const router = useRouter();
  const [buildName, setBuildName] = useState(initialBuildName || "Cấu hình PC của tôi");
  const [selected, setSelected] = useState<Partial<Record<CategoryCode, SelectedSlotItem>>>(
    () => {
      const base: Partial<Record<CategoryCode, SelectedSlotItem>> = { ...(initialSelected ?? {}) };
      if (initialAddProduct) {
        base[initialAddProduct.category.code] = { product: initialAddProduct, quantity: 1 };
      }
      return base;
    },
  );
  const [presets, setPresets] = useState<PresetDTO[]>([]);
  const [drawerSlot, setDrawerSlot] = useState<CategoryCode | null>(null);
  const [drawerSearch, setDrawerSearch] = useState("");
  const [onlyCompatible, setOnlyCompatible] = useState(false);

  const [shareResult, setShareResult] = useState<{ code: string; url: string } | null>(
    initialShareCode ? { code: initialShareCode, url: `/build-pc?share=${initialShareCode}` } : null,
  );
  const [exportingPdf, setExportingPdf] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveNameInput, setSaveNameInput] = useState(initialBuildName || "Cấu hình PC của tôi");

  // Tải draft từ localStorage nếu không có shareCode (hoãn vào microtask để tránh cascading render)
  useEffect(() => {
    if (initialShareCode) return;
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as {
          name?: string;
          slots?: Array<{ slotCode: CategoryCode; productId: string; quantity: number }>;
        };
        if (!parsed.slots?.length) return;
        const byId = new Map(allProducts.map((p) => [p.id, p]));
        const restored: Partial<Record<CategoryCode, SelectedSlotItem>> = {};
        for (const s of parsed.slots) {
          const p = byId.get(s.productId);
          if (p) restored[s.slotCode] = { product: p, quantity: s.quantity || 1 };
        }
        if (initialAddProduct) {
          restored[initialAddProduct.category.code] = { product: initialAddProduct, quantity: 1 };
        }
        if (Object.keys(restored).length > 0) {
          setSelected(restored);
          if (parsed.name) setBuildName(parsed.name);
        }
      } catch {
        // ignore corrupted draft
      }
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lưu draft vào localStorage mỗi khi thay đổi
  useEffect(() => {
    try {
      const slots = Object.entries(selected)
        .filter(([, val]) => Boolean(val))
        .map(([slotCode, val]) => ({
          slotCode: slotCode as CategoryCode,
          productId: val!.product.id,
          quantity: val!.quantity,
        }));
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ name: buildName, slots }));
    } catch {
      // ignore quota errors
    }
  }, [selected, buildName]);

  // Tải 1-Click Presets
  useEffect(() => {
    fetch("/api/build-pc/presets")
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json()) as { success: boolean; data?: { presets: PresetDTO[] } };
        if (json.success && json.data?.presets) setPresets(json.data.presets);
      })
      .catch(() => undefined);
  }, []);

  const selectedItemsList = useMemo(
    () =>
      Object.entries(selected)
        .filter(([, v]) => Boolean(v))
        .map(([slotCode, v]) => ({ slotCode: slotCode as CategoryCode, ...v! })),
    [selected],
  );

  const evaluation = useMemo(
    () =>
      evaluatePcBuild(
        selectedItemsList.map((it) => ({
          slotCode: it.slotCode,
          name: it.product.name,
          price: it.product.flashSale ? it.product.flashSale.salePrice : it.product.price,
          quantity: it.quantity,
          specs: it.product.specs,
        })),
      ),
    [selectedItemsList],
  );

  const selectedSpecsMap = useMemo(() => {
    const map: Partial<Record<CategoryCode, ProductSpecsJson>> = {};
    for (const [slot, val] of Object.entries(selected)) {
      if (val) map[slot as CategoryCode] = val.product.specs;
    }
    return map;
  }, [selected]);

  // Lọc + đẩy linh kiện tương thích lên đầu trong Slide-over Drawer
  const drawerProducts = useMemo(() => {
    if (!drawerSlot) return [];
    const qNorm = drawerSearch.trim().toLowerCase();
    const list = allProducts
      .filter((p) => p.category.code === drawerSlot)
      .filter((p) => {
        if (!qNorm) return true;
        return `${p.name} ${p.brand} ${p.sku} ${JSON.stringify(p.specs)}`
          .toLowerCase()
          .includes(qNorm);
      })
      .map((p) => ({
        product: p,
        compatible: isCandidateCompatible(drawerSlot, p.specs, selectedSpecsMap),
      }))
      .filter((x) => (!onlyCompatible ? true : x.compatible));

    return list.sort((a, b) => {
      if (a.compatible !== b.compatible) return a.compatible ? -1 : 1;
      return a.product.price - b.product.price;
    });
  }, [drawerSlot, drawerSearch, onlyCompatible, allProducts, selectedSpecsMap]);

  function applyPreset(preset: PresetDTO) {
    const byId = new Map(allProducts.map((p) => [p.id, p]));
    const next: Partial<Record<CategoryCode, SelectedSlotItem>> = {};
    for (const it of preset.items) {
      const full = byId.get(it.product.id);
      if (full) next[it.slotCode] = { product: full, quantity: it.quantity };
    }
    setSelected(next);
    setBuildName(`Combo ${preset.name}`);
    setShareResult(null);
    toast.success(`Đã lắp nhanh preset "${preset.name}"!`);
  }

  function clearBuild() {
    setSelected({});
    setShareResult(null);
    setBuildName("Cấu hình PC của tôi");
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function updateQuantity(slot: CategoryCode, delta: number) {
    setSelected((prev) => {
      const cur = prev[slot];
      if (!cur) return prev;
      const nextQty = Math.max(1, Math.min(4, cur.quantity + delta));
      return { ...prev, [slot]: { ...cur, quantity: nextQty } };
    });
  }

  function removeSlot(slot: CategoryCode) {
    setSelected((prev) => {
      const copy = { ...prev };
      delete copy[slot];
      return copy;
    });
  }

  async function handleExportPdf() {
    if (selectedItemsList.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 linh kiện để xuất PDF.");
      return;
    }
    setExportingPdf(true);
    try {
      const res = await fetch("/api/documents/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docType: "BUILD_QUOTE",
          buildName,
          items: selectedItemsList.map((it) => ({
            productId: it.product.id,
            quantity: it.quantity,
          })),
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        toast.error(err?.error ?? "Không thể xuất file PDF.");
        return;
      }
      const docCode = res.headers.get("X-Document-Code") || "bao-gia-techforge";
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${docCode}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Đã xuất PDF ký số QR: ${docCode}.pdf`);
    } catch {
      toast.error("Lỗi kết nối khi xuất PDF.");
    } finally {
      setExportingPdf(false);
    }
  }

  async function handleShareLink() {
    if (selectedItemsList.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 linh kiện trước khi chia sẻ.");
      return;
    }
    setSharing(true);
    try {
      const res = await fetch("/api/build-pc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: buildName,
          saveToAccount: false,
          items: selectedItemsList.map((it) => ({
            productId: it.product.id,
            quantity: it.quantity,
          })),
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { shareCode: string; shareUrl: string };
      };
      if (!res.ok || !json.success || !json.data) {
        toast.error(json.error ?? "Không thể tạo link chia sẻ.");
        return;
      }
      const fullUrl = `${window.location.origin}${json.data.shareUrl}`;
      setShareResult({ code: json.data.shareCode, url: fullUrl });
      await navigator.clipboard?.writeText(fullUrl).catch(() => undefined);
      toast.success(`Đã tạo & sao chép link chia sẻ: ${json.data.shareCode}`);
    } finally {
      setSharing(false);
    }
  }

  function openSaveDialog() {
    if (selectedItemsList.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 linh kiện trước khi lưu.");
      return;
    }
    setSaveNameInput(buildName.trim() || "Cấu hình PC của tôi");
    setSaveDialogOpen(true);
  }

  async function handleSaveToAccount(e?: React.FormEvent) {
    e?.preventDefault();
    if (selectedItemsList.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 linh kiện.");
      return;
    }
    const finalName = saveNameInput.trim() || buildName.trim() || "Cấu hình PC của tôi";
    setSaving(true);
    try {
      const res = await fetch("/api/build-pc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: finalName,
          saveToAccount: true,
          items: selectedItemsList.map((it) => ({
            productId: it.product.id,
            quantity: it.quantity,
          })),
        }),
      });
      if (res.status === 401) {
        toast.info("Vui lòng đăng nhập để lưu cấu hình — hệ thống đã giữ nguyên bản nháp.");
        setSaveDialogOpen(false);
        router.push("/login?next=/build-pc");
        return;
      }
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { shareCode: string; shareUrl: string };
      };
      if (!res.ok || !json.success || !json.data) {
        toast.error(json.error ?? "Không thể lưu cấu hình.");
        return;
      }
      setBuildName(finalName);
      setShareResult({
        code: json.data.shareCode,
        url: `${window.location.origin}${json.data.shareUrl}`,
      });
      setSaveDialogOpen(false);
      toast.success(`Đã lưu "${finalName}" vào Cấu hình PC!`, {
        action: {
          label: "Xem ngay",
          onClick: () => router.push("/account?tab=builds"),
        },
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleBuyBuildNow() {
    if (selectedItemsList.length === 0 || buyingNow) {
      if (selectedItemsList.length === 0) toast.error("Chưa có linh kiện nào để mua.");
      return;
    }
    setBuyingNow(true);
    try {
      const buyParam = selectedItemsList
        .map((it) => `${encodeURIComponent(it.product.id)}:${it.quantity}`)
        .join(",");
      const meRes = await fetch("/api/auth/me", { credentials: "include" }).catch(() => null);
      const meJson =
        meRes && meRes.ok
          ? ((await meRes.json().catch(() => null)) as { data?: { user?: unknown | null } } | null)
          : null;
      if (!meJson?.data?.user) {
        toast.info("Đăng nhập để thanh toán bộ PC này — giỏ hàng cũ vẫn được giữ nguyên!");
        router.push(`/login?next=${encodeURIComponent(`/checkout?buy=${buyParam}`)}`);
        return;
      }
      router.push(`/checkout?buy=${buyParam}`);
    } finally {
      setBuyingNow(false);
    }
  }

  const slotHasError = (slot: CategoryCode) =>
    evaluation.errors.some((e) => e.slots.includes(slot));

  const psuBarColor =
    evaluation.psuLevel === "DANGER"
      ? "bg-[#E11D48]"
      : evaluation.psuLevel === "MODERATE"
        ? "bg-[#F59E0B]"
        : "bg-[#10B981]";

  const renderSlotRow = (slotCode: CategoryCode, isCore: boolean) => {
    const meta = CATEGORY_META[slotCode];
    const item = selected[slotCode];
    const hasErr = isCore && slotHasError(slotCode);
    const price = item
      ? item.product.flashSale
        ? item.product.flashSale.salePrice
        : item.product.price
      : 0;

    return (
      <div
        key={slotCode}
        className={`flex flex-col gap-3 rounded-xl border p-3.5 transition-all sm:flex-row sm:items-center ${
          hasErr
            ? "border-rose-300 bg-rose-50/50"
            : item
              ? "border-emerald-200/80 bg-white"
              : "border-[#E2E8F0] bg-white hover:border-slate-300"
        }`}
      >
        <div className="flex w-full items-center gap-3 sm:w-44 sm:shrink-0">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-[#F8FAFC]">
            <ProductImage
              src={item ? item.product.imageUrl : meta.fallbackImg}
              alt={item ? item.product.name : meta.label}
              categoryCode={slotCode}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#0F172A]">{meta.shortLabel}</p>
            <p className="font-mono text-[10px] text-[#475569]">
              {isCore ? "Cốt lõi" : "Ngoại vi"}
            </p>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          {item ? (
            <div>
              <Link
                href={`/products/${item.product.slug}`}
                className="line-clamp-1 text-sm font-bold text-[#0F172A] hover:text-[#E11D48]"
              >
                {item.product.name}
              </Link>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <CopyableCode code={item.product.sku} variant="sku" />
                {extractSpecHighlights(slotCode, item.product.specs).map((chip) => (
                  <span
                    key={chip}
                    className="rounded border border-slate-200 bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] text-[#475569]"
                  >
                    {chip}
                  </span>
                ))}
                {hasErr && (
                  <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-[#E11D48]">
                    <AlertTriangle className="h-3 w-3" />
                    Xung đột
                  </span>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400">Chưa chọn {meta.label.toLowerCase()}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          {item && (
            <>
              {slotCode === "RAM" || slotCode === "SSD" || slotCode === "MONITOR" ? (
                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-[#F8FAFC]">
                  <button
                    type="button"
                    onClick={() => updateQuantity(slotCode, -1)}
                    className="px-2 py-1 text-xs font-bold text-slate-600 hover:text-[#E11D48]"
                  >
                    −
                  </button>
                  <span className="px-2 font-mono text-xs font-bold text-[#0F172A]">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(slotCode, 1)}
                    className="px-2 py-1 text-xs font-bold text-slate-600 hover:text-[#E11D48]"
                  >
                    +
                  </button>
                </div>
              ) : null}

              <span className="min-w-[100px] text-right font-mono text-sm font-extrabold tabular-nums text-[#E11D48]">
                {formatVnd(price * item.quantity)}
              </span>

              <button
                type="button"
                onClick={() => removeSlot(slotCode)}
                title="Gỡ linh kiện"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-rose-300 hover:text-[#E11D48]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              setDrawerSlot(slotCode);
              setDrawerSearch("");
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-all active:scale-95 ${
              item
                ? "border border-slate-300 bg-white text-[#0F172A] hover:border-rose-400 hover:text-[#E11D48]"
                : "bg-slate-900 text-white hover:bg-[#E11D48]"
            }`}
          >
            {item ? <RefreshCw className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {item ? "Đổi" : "Chọn"}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* 1-Click Preset Builds */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#E11D48]" />
            <h2 className="text-sm font-extrabold text-[#0F172A]">
              1-Click Preset Builds (Lắp nhanh bộ 8 linh kiện tương thích)
            </h2>
          </div>
          <button
            type="button"
            onClick={clearBuild}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569] hover:text-[#E11D48]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Làm mới cấu hình
          </button>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {presets.length === 0
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-100" />
              ))
            : presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="group flex flex-col items-start rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-left transition-all hover:border-rose-500/60 hover:bg-rose-50/40 active:scale-[0.99]"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white group-hover:bg-[#E11D48]">
                      {preset.badge}
                    </span>
                    <span className="font-mono text-xs font-extrabold text-[#E11D48]">
                      {preset.targetBudgetLabel}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-extrabold text-[#0F172A]">{preset.name}</p>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-[#475569]">
                    {preset.tagline}
                  </p>
                </button>
              ))}
        </div>
      </section>

      {/* Main 2-column PCPartPicker Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Rows */}
        <div className="space-y-6 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5">
            <label htmlFor="build-name" className="text-xs font-bold text-[#475569]">
              Tên cấu hình:
            </label>
            <input
              id="build-name"
              type="text"
              value={buildName}
              onChange={(e) => setBuildName(e.target.value)}
              className="flex-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-sm font-bold text-[#0F172A] focus:border-[#E11D48] focus:outline-none"
            />
          </div>

          {/* 8 CORE_PC */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0F172A]">
                1. Nhóm 8 linh kiện cốt lõi (Kiểm tra 4 quy tắc tương thích)
              </h2>
              <span className="font-mono text-xs text-[#475569]">
                {CORE_PC_SLOTS.filter((s) => Boolean(selected[s])).length}/8 đã chọn
              </span>
            </div>
            {CORE_PC_SLOTS.map((slot) => renderSlotRow(slot, true))}
          </div>

          {/* 3 PERIPHERAL */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0F172A]">
                2. Thiết bị ngoại vi mua kèm (Tùy chọn)
              </h2>
              <span className="text-[11px] text-[#475569]">
                Chỉ cộng tiền báo giá, không check tương thích
              </span>
            </div>
            {PERIPHERAL_SLOTS.map((slot) => renderSlotRow(slot, false))}
          </div>
        </div>

        {/* Right Sticky Summary */}
        <aside className="lg:col-span-4">
          <div className="sticky top-20 space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
            {/* Status Banner */}
            <div
              className={`rounded-xl border p-3.5 ${
                selectedItemsList.length === 0
                  ? "border-slate-200 bg-[#F8FAFC] text-[#475569]"
                  : evaluation.isCompatible
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-rose-200 bg-rose-50 text-rose-900"
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-extrabold">
                {selectedItemsList.length === 0 ? (
                  <Zap className="h-4 w-4 text-slate-400" />
                ) : evaluation.isCompatible ? (
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-[#E11D48]" />
                )}
                <span>
                  {selectedItemsList.length === 0
                    ? "Hãy chọn linh kiện hoặc bấm Preset"
                    : evaluation.isCompatible
                      ? "Tương thích 100% — An toàn lắp ráp"
                      : `Phát hiện ${evaluation.errors.length} lỗi xung đột phần cứng`}
                </span>
              </div>
              {evaluation.errors.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-[11px] font-medium">
                  {evaluation.errors.map((err, idx) => (
                    <li key={idx}>{err.message}</li>
                  ))}
                </ul>
              )}
              {evaluation.warnings.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-[11px] text-amber-800">
                  {evaluation.warnings.map((w, idx) => (
                    <li key={idx}>{w.message}</li>
                  ))}
                </ul>
              )}
            </div>

            {/* PSU Wattage Meter */}
            <div className="space-y-2 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-extrabold text-[#0F172A]">
                  <Zap className="h-3.5 w-3.5 text-[#F59E0B]" />
                  Thanh đo công suất PSU
                </span>
                <span className="font-mono font-extrabold tabular-nums text-[#0F172A]">
                  {evaluation.psuWattage ? `${evaluation.psuLoadPct}% tải` : "Chưa chọn PSU"}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${psuBarColor}`}
                  style={{
                    width: `${
                      evaluation.psuWattage
                        ? Math.min(100, Math.max(6, evaluation.psuLoadPct))
                        : 0
                    }%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between font-mono text-[10px] text-[#475569]">
                <span>Ước tính: {evaluation.estimatedTdp}W</span>
                <span>Khuyến nghị: ≥ {evaluation.requiredWattage}W</span>
                <span>PSU: {evaluation.psuWattage ? `${evaluation.psuWattage}W` : "—"}</span>
              </div>
              <div className="flex items-center gap-3 pt-1 text-[10px] text-[#475569]">
                <span className="inline-flex items-center gap-1">
                  <i className="h-2 w-2 rounded-full bg-[#10B981]" /> &lt;70%
                </span>
                <span className="inline-flex items-center gap-1">
                  <i className="h-2 w-2 rounded-full bg-[#F59E0B]" /> 70–90%
                </span>
                <span className="inline-flex items-center gap-1">
                  <i className="h-2 w-2 rounded-full bg-[#E11D48]" /> &gt;90%
                </span>
              </div>
            </div>

            {/* Segment & Total Price */}
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#475569]">Phân khúc cấu hình:</span>
                <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                  {evaluation.segment}
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-bold text-[#0F172A]">Tổng chi phí dự kiến:</span>
                <span className="font-mono text-2xl font-extrabold tabular-nums text-[#E11D48]">
                  {formatVnd(evaluation.totalPrice)}
                </span>
              </div>
            </div>

            {/* Share Result */}
            {shareResult && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs">
                <p className="font-bold text-emerald-800">
                  Mã chia sẻ: <span className="font-mono">{shareResult.code}</span>
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareResult.url}
                    className="flex-1 rounded border border-emerald-200 bg-white px-2 py-1 font-mono text-[10px] text-[#0F172A]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(shareResult.url);
                      toast.success("Đã sao chép link!");
                    }}
                    className="rounded bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                    aria-label="Sao chép link"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handleBuyBuildNow}
                disabled={buyingNow || selectedItemsList.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E11D48] px-4 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#BE123C] disabled:opacity-45 active:scale-95"
              >
                <Zap className="h-4 w-4" />
                {buyingNow ? "Đang chuyển..." : "Mua ngay bộ PC này"}
              </button>

              <button
                type="button"
                onClick={openSaveDialog}
                disabled={saving || selectedItemsList.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 transition-all hover:bg-emerald-100 disabled:opacity-45 active:scale-95"
              >
                <Bookmark className="h-4 w-4 text-emerald-600" />
                {saving ? "Đang lưu..." : "Lưu vào Cấu hình PC (Đặt tên)"}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={exportingPdf || selectedItemsList.length === 0}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2.5 text-xs font-bold text-white transition-all hover:bg-slate-800 disabled:opacity-45 active:scale-95"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  {exportingPdf ? "Đang xuất..." : "Xuất PDF QR"}
                </button>
                <button
                  type="button"
                  onClick={handleShareLink}
                  disabled={sharing || selectedItemsList.length === 0}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-[#0F172A] transition-all hover:border-rose-400 hover:text-[#E11D48] disabled:opacity-45 active:scale-95"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  {sharing ? "Đang tạo..." : "Chia sẻ link"}
                </button>
              </div>
              <p className="text-center text-[10.5px] text-[#475569]">
                Lưu thành 1 gói gọn gàng tại{" "}
                <Link href="/account?tab=builds" className="font-bold text-[#E11D48] hover:underline">
                  Cấu hình PC đã lưu
                </Link>{" "}
                — không làm rối giỏ hàng.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Slide-Over Component Picker Drawer */}
      {drawerSlot && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Đóng chọn linh kiện"
            onClick={() => setDrawerSlot(null)}
            className="flex-1 bg-slate-950/60 backdrop-blur-xs"
          />
          <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  Chọn {CATEGORY_META[drawerSlot].label}
                </h3>
                <p className="text-xs text-[#475569]">
                  Linh kiện tương thích được gắn nhãn xanh và ưu tiên xếp đầu
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerSlot(null)}
                aria-label="Đóng"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-[#F8FAFC] px-5 py-3">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={drawerSearch}
                  onChange={(e) => setDrawerSearch(e.target.value)}
                  placeholder="Tìm hãng, mã SKU, CPU, socket, dung lượng..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-xs focus:border-[#E11D48] focus:outline-none"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={onlyCompatible}
                  onChange={(e) => setOnlyCompatible(e.target.checked)}
                  className="h-4 w-4 accent-[#10B981]"
                />
                Chỉ tương thích
              </label>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {drawerProducts.length === 0 ? (
                <p className="py-12 text-center text-xs text-[#475569]">
                  Không tìm thấy linh kiện phù hợp. Hãy tắt bộ lọc &ldquo;Chỉ tương thích&rdquo; để xem toàn bộ.
                </p>
              ) : (
                drawerProducts.map(({ product, compatible }) => {
                  const pPrice = product.flashSale ? product.flashSale.salePrice : product.price;
                  const isCurrent = selected[drawerSlot]?.product.id === product.id;
                  return (
                    <div
                      key={product.id}
                      className={`flex items-center gap-3 rounded-xl border p-3 transition-all ${
                        isCurrent
                          ? "border-[#E11D48] bg-rose-50/40"
                          : compatible
                            ? "border-emerald-200/80 bg-white hover:border-emerald-400"
                            : "border-slate-200 bg-slate-50/70 opacity-85"
                      }`}
                    >
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-[#F8FAFC]">
                        <ProductImage
                          src={product.imageUrl}
                          alt={product.name}
                          categoryCode={drawerSlot}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold text-slate-500">
                            {product.brand}
                          </span>
                          {CORE_PC_SLOTS.includes(drawerSlot) && (
                            <span
                              className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                compatible
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-rose-100 text-[#E11D48]"
                              }`}
                            >
                              {compatible ? (
                                <>
                                  <CheckCircle2 className="h-2.5 w-2.5" />
                                  Tương thích
                                </>
                              ) : (
                                <>
                                  <AlertTriangle className="h-2.5 w-2.5" />
                                  Lệch thông số
                                </>
                              )}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-xs font-bold text-[#0F172A]">
                          {product.name}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <CopyableCode code={product.sku} variant="sku" />
                          {extractSpecHighlights(drawerSlot, product.specs).map((chip) => (
                            <span
                              key={chip}
                              className="rounded border border-slate-200 bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[9px] text-[#475569]"
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-mono text-sm font-extrabold tabular-nums text-[#E11D48]">
                          {formatVnd(pPrice)}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSelected((prev) => ({
                              ...prev,
                              [drawerSlot]: { product, quantity: 1 },
                            }));
                            setDrawerSlot(null);
                            toast.success(`Đã chọn ${product.name}`);
                          }}
                          className="mt-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#E11D48] active:scale-95"
                        >
                          {isCurrent ? "Đang chọn" : "Chọn"}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
      {/* Save PC Build Name Modal */}
      <Dialog.Root open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-[80] w-[94vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 shadow-2xl outline-none ring-1 ring-slate-200">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <Dialog.Title className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                  <Bookmark className="h-4 w-4 text-emerald-600" />
                  Lưu vào Cấu hình PC
                </Dialog.Title>
                <Dialog.Description className="mt-0.5 text-xs text-[#475569]">
                  Đặt tên dễ nhớ để quản lý, đổi từng linh kiện hoặc đặt mua trọn bộ sau này.
                </Dialog.Description>
              </div>
              <Dialog.Close className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-[#0F172A]">
                <X className="h-4 w-4" />
              </Dialog.Close>
            </div>

            <form onSubmit={(e) => void handleSaveToAccount(e)} className="mt-4 space-y-4 text-xs">
              <div>
                <label
                  htmlFor="save-build-name-input"
                  className="mb-1.5 block font-bold text-[#475569]"
                >
                  Tên cấu hình PC
                </label>
                <input
                  id="save-build-name-input"
                  autoFocus
                  required
                  minLength={2}
                  maxLength={120}
                  value={saveNameInput}
                  onChange={(e) => setSaveNameInput(e.target.value)}
                  placeholder="Ví dụ: PC Gaming 2K 35 triệu, Máy đồ họa văn phòng..."
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm font-semibold text-[#0F172A] outline-none focus:border-[#E11D48] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F8FAFC] p-3 text-center ring-1 ring-slate-100">
                <div>
                  <span className="block text-[10px] text-[#475569]">Linh kiện</span>
                  <strong className="font-mono text-sm font-extrabold text-[#0F172A]">
                    {selectedItemsList.length} món
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] text-[#475569]">Công suất</span>
                  <strong className="font-mono text-sm font-extrabold text-[#0F172A]">
                    {evaluation.estimatedTdp}W
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] text-[#475569]">Tổng tiền</span>
                  <strong className="font-mono text-sm font-extrabold text-[#E11D48]">
                    {formatVnd(evaluation.totalPrice)}
                  </strong>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Dialog.Close className="h-9 rounded-xl border border-slate-200 px-4 font-semibold text-slate-700 hover:bg-slate-50">
                  Hủy
                </Dialog.Close>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#E11D48] px-4 font-bold text-white hover:bg-[#BE123C] disabled:opacity-50"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {saving ? "Đang lưu..." : "Xác nhận lưu"}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
