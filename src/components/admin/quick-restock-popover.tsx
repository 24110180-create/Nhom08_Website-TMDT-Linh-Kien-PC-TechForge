"use client";

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { PackagePlus, X } from "lucide-react";
import { toast } from "sonner";

interface QuickRestockPopoverProps {
  productId: string;
  sku: string;
  productName: string;
  currentStock: number;
  onSuccess: (newStock: number) => void;
  trigger?: React.ReactNode;
}

export function QuickRestockPopover({
  productId,
  sku,
  productName,
  currentStock,
  onSuccess,
  trigger,
}: QuickRestockPopoverProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"delta" | "set">("delta");
  const [delta, setDelta] = useState<number>(10);
  const [newStock, setNewStock] = useState<string>(String(currentStock + 10));
  const [reason, setReason] = useState("Nhập bổ sung định kỳ từ nhà phân phối");
  const [saving, setSaving] = useState(false);

  async function submitRestock(overrideDelta?: number) {
    const cleanReason = reason.trim();
    if (cleanReason.length < 2) {
      toast.error("Vui lòng nhập lý do nhập kho.");
      return;
    }

    const payload =
      overrideDelta !== undefined
        ? { id: productId, delta: overrideDelta, reason: cleanReason }
        : mode === "delta"
          ? { id: productId, delta: Number(delta), reason: cleanReason }
          : { id: productId, newStock: Number(newStock), reason: cleanReason };

    if (
      ("delta" in payload && (!Number.isFinite(payload.delta) || (payload.delta ?? 0) < 1)) ||
      ("newStock" in payload && (!Number.isFinite(payload.newStock) || (payload.newStock ?? -1) < 0))
    ) {
      toast.error("Số lượng không hợp lệ.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/operations/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { stock: number; previousStock: number };
      };
      if (!res.ok || !json.success || !json.data) {
        toast.error(json.error ?? "Không thể nhập kho.");
        return;
      }
      toast.success(
        `Đã nhập kho ${sku}: ${json.data.previousStock} → ${json.data.stock} sản phẩm`,
      );
      setOpen(false);
      onSuccess(json.data.stock);
    } catch {
      toast.error("Lỗi kết nối máy chủ khi nhập kho.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setNewStock(String(currentStock + 10));
        }
      }}
    >
      <Popover.Trigger asChild>
        {trigger ?? (
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 active:scale-95"
          >
            <PackagePlus className="h-3.5 w-3.5" />
            Nhập nhanh
          </button>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          className="no-print z-50 w-72 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl shadow-slate-900/10 outline-none"
        >
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0F172A]">Nhập kho nhanh</p>
              <p className="truncate text-[11px] text-slate-500" title={productName}>
                {sku} · Hiện còn{" "}
                <span className="font-bold text-[#0F172A] tabular-nums">{currentStock}</span>
              </p>
            </div>
            <Popover.Close
              aria-label="Đóng"
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </Popover.Close>
          </div>

          <div className="mt-2.5 space-y-2.5">
            {/* Quick +5 / +10 / +20 presets */}
            <div className="grid grid-cols-3 gap-1.5">
              {[5, 10, 20].map((qty) => (
                <button
                  key={qty}
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setMode("delta");
                    setDelta(qty);
                    void submitRestock(qty);
                  }}
                  className="rounded-lg border border-slate-200 bg-[#F8FAFC] py-1.5 text-xs font-bold text-[#0F172A] transition-all hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50 tabular-nums"
                >
                  +{qty}
                </button>
              ))}
            </div>

            {/* Mode toggle */}
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setMode("delta")}
                className={`flex-1 rounded-md py-1 transition-colors ${
                  mode === "delta" ? "bg-white text-[#0F172A] shadow-2xs" : "text-slate-500"
                }`}
              >
                Cộng thêm
              </button>
              <button
                type="button"
                onClick={() => setMode("set")}
                className={`flex-1 rounded-md py-1 transition-colors ${
                  mode === "set" ? "bg-white text-[#0F172A] shadow-2xs" : "text-slate-500"
                }`}
              >
                Đặt tồn mới
              </button>
            </div>

            <input
              type="number"
              min={mode === "delta" ? 1 : 0}
              value={mode === "delta" ? delta : newStock}
              onChange={(e) => {
                if (mode === "delta") setDelta(Number(e.target.value));
                else setNewStock(e.target.value);
              }}
              aria-label="Số lượng"
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-semibold text-[#0F172A] outline-none focus:border-[#E11D48] tabular-nums"
            />

            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                Lý do nhập kho (ghi Audit Log)
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="VD: Nhập lô mới từ Synnex FPT"
                className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-[11.5px] text-[#0F172A] outline-none focus:border-[#E11D48]"
              />
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() => void submitRestock()}
              className="h-9 w-full rounded-lg bg-[#0F172A] text-xs font-bold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? "Đang cập nhật..." : "Xác nhận nhập kho"}
            </button>
          </div>
          <Popover.Arrow className="fill-white" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
