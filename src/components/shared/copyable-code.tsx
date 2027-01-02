"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

export type CopyableCodeVariant = "order" | "sku" | "doc";

const VARIANT_CLASSES: Record<CopyableCodeVariant, string> = {
  order:
    "border-rose-200/90 bg-rose-50/80 text-[#E11D48] hover:border-rose-300 hover:bg-rose-100/70",
  sku:
    "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900",
  doc:
    "border-emerald-200/90 bg-emerald-50/80 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-100/70",
};

const VARIANT_LABEL: Record<CopyableCodeVariant, string> = {
  order: "mã đơn hàng",
  sku: "mã SKU",
  doc: "mã chứng từ",
};

interface CopyableCodeProps {
  code: string;
  variant?: CopyableCodeVariant;
  prefix?: string;
  size?: "xs" | "sm";
  className?: string;
  /** Khi hiển thị bên trong <a>/<Link>, dùng stopPropagation để không nhảy trang khi bấm Copy */
  stopLinkNavigation?: boolean;
}

export function CopyableCode({
  code,
  variant = "sku",
  prefix,
  size = "xs",
  className = "",
  stopLinkNavigation = true,
}: CopyableCodeProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy(e: React.MouseEvent<HTMLButtonElement>) {
    if (stopLinkNavigation) {
      e.preventDefault();
      e.stopPropagation();
    }
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success(`Đã sao chép ${VARIANT_LABEL[variant]}: ${code}`);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Không thể sao chép vào bộ nhớ tạm.");
    }
  }

  const sizeCls =
    size === "sm"
      ? "px-2 py-1 text-xs gap-1.5"
      : "px-1.5 py-0.5 text-[10.5px] gap-1";

  return (
    <button
      type="button"
      onClick={(e) => void handleCopy(e)}
      title={`Bấm để sao chép ${VARIANT_LABEL[variant]}`}
      className={`inline-flex max-w-full items-center rounded-md border font-semibold tracking-tight tabular-nums transition-all active:scale-95 ${VARIANT_CLASSES[variant]} ${sizeCls} ${className}`}
    >
      {prefix && <span className="font-normal opacity-75">{prefix}</span>}
      <span className="truncate">{code}</span>
      {copied ? (
        <Check className="h-3 w-3 shrink-0 text-emerald-600" />
      ) : (
        <Copy className="h-2.5 w-2.5 shrink-0 opacity-60" />
      )}
    </button>
  );
}
