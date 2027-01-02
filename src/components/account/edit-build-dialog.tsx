"use client";

import { useEffect, useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Check,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { BuildDTO } from "@/components/account/account-portal";
import { CopyableCode } from "@/components/shared/copyable-code";
import { formatVnd } from "@/lib/security";

interface CandidateProduct {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  price: number;
  stock: number;
  category: { code: string; name: string };
}

interface EditableItem {
  productId: string;
  slotCode: string;
  quantity: number;
  name: string;
  sku: string;
  slug: string;
  price: number;
  inStock: boolean;
  categoryCode: string;
}

const ALL_SLOTS = [
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
  "MONITOR",
  "KEYBOARD",
  "MOUSE",
] as const;

const SLOT_LABEL: Record<string, string> = {
  CPU: "CPU",
  MAINBOARD: "Mainboard",
  RAM: "RAM",
  VGA: "VGA",
  SSD: "SSD",
  PSU: "Nguồn PSU",
  CASE: "Case",
  COOLER: "Tản nhiệt",
  MONITOR: "Màn hình",
  KEYBOARD: "Bàn phím",
  MOUSE: "Chuột",
};

export function EditBuildDialog({
  build,
  onClose,
  onSaved,
  onBuyNow,
}: {
  build: BuildDTO | null;
  onClose: () => void;
  onSaved: () => void;
  onBuyNow: (buyParam: string, buildId: string) => void;
}) {
  const [name, setName] = useState("");
  const [items, setItems] = useState<EditableItem[]>([]);
  const [pickerSlot, setPickerSlot] = useState<string | null>(null);
  const [pickerQuery, setPickerQuery] = useState("");
  const [candidates, setCandidates] = useState<CandidateProduct[]>([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [saving, setSaving] = useState(false);

  // Sync draft state cleanly when a build opens (adjusting state on prop change without synchronous setState in effect)
  const [prevBuildId, setPrevBuildId] = useState<string | null>(null);
  if (build && build.id !== prevBuildId) {
    setPrevBuildId(build.id);
    setName(build.name);
    setItems(build.items.map((it) => ({ ...it })));
    setPickerSlot(null);
    setPickerQuery("");
    setCandidates([]);
  } else if (!build && prevBuildId !== null) {
    setPrevBuildId(null);
  }

  useEffect(() => {
    if (!pickerSlot) return;
    let active = true;
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoadingCandidates(true);
      try {
        const sp = new URLSearchParams({
          category: pickerSlot,
          limit: "30",
        });
        if (pickerQuery.trim()) sp.set("q", pickerQuery.trim());
        const res = await fetch(`/api/products?${sp.toString()}`, {
          signal: ctrl.signal,
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          data?: { items?: CandidateProduct[] };
        };
        if (active) setCandidates(json.data?.items ?? []);
      } catch {
        // Ignore abort
      } finally {
        if (active) setLoadingCandidates(false);
      }
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [pickerSlot, pickerQuery]);

  const totalPrice = useMemo(
    () => items.reduce((s, it) => s + it.price * it.quantity, 0),
    [items],
  );

  const missingSlots = useMemo(() => {
    const used = new Set(items.map((i) => i.slotCode));
    return ALL_SLOTS.filter((s) => !used.has(s));
  }, [items]);

  function selectCandidate(prod: CandidateProduct) {
    if (!pickerSlot) return;
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.slotCode === pickerSlot);
      const nextItem: EditableItem = {
        productId: prod.id,
        slotCode: pickerSlot,
        quantity: idx >= 0 ? prev[idx].quantity : 1,
        name: prod.name,
        sku: prod.sku,
        slug: prod.slug,
        price: prod.price,
        inStock: prod.stock > 0,
        categoryCode: prod.category.code,
      };
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = nextItem;
        return copy;
      }
      return [...prev, nextItem];
    });
    toast.success(`Đã chọn ${prod.name} cho khe ${SLOT_LABEL[pickerSlot] ?? pickerSlot}`);
    setPickerSlot(null);
    setPickerQuery("");
  }

  function updateQty(slotCode: string, delta: number) {
    setItems((prev) =>
      prev.map((it) =>
        it.slotCode === slotCode
          ? { ...it, quantity: Math.max(1, Math.min(4, it.quantity + delta)) }
          : it,
      ),
    );
  }

  function removeItem(slotCode: string) {
    setItems((prev) => prev.filter((it) => it.slotCode !== slotCode));
  }

  async function saveChanges(buyAfter = false) {
    if (!build) return;
    if (items.length === 0) {
      toast.error("Cấu hình cần giữ ít nhất 1 linh kiện.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/build-pc/${encodeURIComponent(build.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: name.trim() || build.name,
          items: items.map((it) => ({
            productId: it.productId,
            quantity: it.quantity,
          })),
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { isCompatible?: boolean };
      };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể lưu thay đổi cấu hình.");
        return;
      }
      toast.success(
        json.data?.isCompatible === false
          ? "Đã cập nhật cấu hình (lưu ý: có cảnh báo xung đột phần cứng!)."
          : "Đã cập nhật cấu hình PC thành công!",
      );
      onSaved();
      if (buyAfter) {
        const buyParam = items
          .filter((i) => i.inStock)
          .map((i) => `${encodeURIComponent(i.productId)}:${i.quantity}`)
          .join(",");
        if (buyParam) {
          onBuyNow(buyParam, build.id);
        }
      }
      onClose();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSaving(false);
    }
  }

  const currentSlotItem = pickerSlot
    ? items.find((i) => i.slotCode === pickerSlot) ?? null
    : null;

  return (
    <Dialog.Root
      open={Boolean(build)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-[80] flex max-h-[90vh] w-[95vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-white shadow-2xl outline-none ring-1 ring-slate-200">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <Dialog.Title className="text-base font-extrabold text-[#0F172A]">
                Chỉnh sửa &amp; Đổi linh kiện cấu hình
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 text-xs text-[#475569]">
                Đổi bất kỳ 1 món nào, thêm chuột/bàn phím/màn hình hoặc đổi số lượng rồi lưu trực tiếp vào{" "}
                <strong className="font-mono text-[#0F172A]">{build?.shareCode}</strong>.
              </Dialog.Description>
            </div>
            <Dialog.Close className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-[#0F172A]">
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
            {/* Build Name */}
            <div>
              <label className="mb-1 block font-bold text-[#475569]">Tên cấu hình</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-xs font-bold text-[#0F172A] outline-none focus:border-[#E11D48] focus:bg-white"
              />
            </div>

            {/* Inline Component Picker when swapping/adding a slot */}
            {pickerSlot ? (
              <div className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50/40 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-[#0F172A]">
                    Chọn sản phẩm mới cho khe{" "}
                    <span className="text-[#E11D48]">{SLOT_LABEL[pickerSlot] ?? pickerSlot}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPickerSlot(null);
                      setPickerQuery("");
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-[#0F172A]"
                  >
                    Quay lại danh sách
                  </button>
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    value={pickerQuery}
                    onChange={(e) => setPickerQuery(e.target.value)}
                    placeholder={`Tìm ${SLOT_LABEL[pickerSlot] ?? pickerSlot} theo tên, hãng hoặc SKU...`}
                    className="h-9 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-9 text-xs outline-none focus:border-[#E11D48]"
                  />
                </div>

                <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {loadingCandidates ? (
                    <div className="py-6 text-center text-slate-400">Đang tải danh sách...</div>
                  ) : candidates.length === 0 ? (
                    <div className="py-6 text-center text-slate-500">
                      Không tìm thấy sản phẩm phù hợp.
                    </div>
                  ) : (
                    candidates.map((cand) => {
                      const isCurrent = currentSlotItem?.productId === cand.id;
                      const diff = currentSlotItem ? cand.price - currentSlotItem.price : 0;
                      return (
                        <div
                          key={cand.id}
                          className={`flex items-center justify-between gap-3 rounded-xl border bg-white p-3 transition-colors ${
                            isCurrent
                              ? "border-emerald-300 ring-1 ring-emerald-200"
                              : "border-slate-200 hover:border-rose-300"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-1 font-bold text-[#0F172A]">{cand.name}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                {cand.brand}
                              </span>
                              <CopyableCode code={cand.sku} variant="sku" />
                              <span
                                className={`text-[10.5px] font-semibold ${
                                  cand.stock > 0 ? "text-emerald-700" : "text-rose-600"
                                }`}
                              >
                                {cand.stock > 0 ? `Còn ${cand.stock}` : "Hết hàng"}
                              </span>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-mono font-extrabold text-[#E11D48] tabular-nums">
                              {formatVnd(cand.price)}
                            </p>
                            {currentSlotItem && !isCurrent && (
                              <p
                                className={`font-mono text-[10px] font-semibold tabular-nums ${
                                  diff > 0 ? "text-amber-700" : "text-emerald-700"
                                }`}
                              >
                                {diff > 0 ? `+${formatVnd(diff)}` : formatVnd(diff)}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={cand.stock <= 0 || isCurrent}
                            onClick={() => selectCandidate(cand)}
                            className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-3 text-[11px] font-bold transition-colors ${
                              isCurrent
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-900 text-white hover:bg-[#E11D48] disabled:opacity-40"
                            }`}
                          >
                            {isCurrent ? (
                              <>
                                <Check className="h-3 w-3" /> Đang dùng
                              </>
                            ) : (
                              "Chọn"
                            )}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Current Build Items */}
                <div className="space-y-2">
                  <p className="font-bold text-[#475569]">
                    Linh kiện hiện có ({items.length})
                  </p>
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                    {items.map((it) => (
                      <div
                        key={it.slotCode}
                        className="flex flex-wrap items-center justify-between gap-2.5 p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                              {SLOT_LABEL[it.slotCode] ?? it.slotCode}
                            </span>
                            <CopyableCode code={it.sku} variant="sku" />
                          </div>
                          <p className="mt-1 line-clamp-1 font-bold text-[#0F172A]">{it.name}</p>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-[#F8FAFC]">
                            <button
                              type="button"
                              onClick={() => updateQty(it.slotCode, -1)}
                              className="px-2 py-0.5 font-bold text-slate-600 hover:text-[#E11D48]"
                            >
                              −
                            </button>
                            <span className="w-6 text-center font-mono font-bold tabular-nums">
                              {it.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(it.slotCode, 1)}
                              className="px-2 py-0.5 font-bold text-slate-600 hover:text-[#E11D48]"
                            >
                              +
                            </button>
                          </div>

                          <span className="min-w-[84px] text-right font-mono font-bold text-[#0F172A] tabular-nums">
                            {formatVnd(it.price * it.quantity)}
                          </span>

                          <button
                            type="button"
                            onClick={() => {
                              setPickerSlot(it.slotCode);
                              setPickerQuery("");
                            }}
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-bold text-[#E11D48] hover:bg-rose-100"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Đổi
                          </button>

                          <button
                            type="button"
                            onClick={() => removeItem(it.slotCode)}
                            title="Gỡ linh kiện"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-rose-300 hover:text-[#E11D48]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Add missing slots (e.g. Mouse, Keyboard, Monitor, Cooler...) */}
                {missingSlots.length > 0 && (
                  <div className="space-y-2 rounded-xl bg-[#F8FAFC] p-3.5">
                    <p className="font-bold text-[#475569]">
                      Thêm nhanh linh kiện / phụ kiện còn thiếu
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {missingSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => {
                            setPickerSlot(slot);
                            setPickerQuery("");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F172A] transition-colors hover:border-[#E11D48] hover:text-[#E11D48]"
                        >
                          <Plus className="h-3 w-3" />
                          {SLOT_LABEL[slot] ?? slot}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
            <div>
              <span className="block text-[10.5px] text-[#475569]">Tổng ước tính mới</span>
              <span className="font-mono text-lg font-extrabold text-[#E11D48] tabular-nums">
                {formatVnd(totalPrice)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Dialog.Close className="h-9 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Hủy
              </Dialog.Close>
              <button
                type="button"
                disabled={saving || items.length === 0}
                onClick={() => void saveChanges(false)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
              <button
                type="button"
                disabled={saving || items.length === 0}
                onClick={() => void saveChanges(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#E11D48] px-4 text-xs font-bold text-white hover:bg-[#BE123C] disabled:opacity-50"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                Lưu &amp; Mua ngay
              </button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
