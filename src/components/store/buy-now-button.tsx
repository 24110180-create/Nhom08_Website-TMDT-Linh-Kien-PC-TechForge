"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard } from "lucide-react";
import { toast } from "sonner";
import { trackClientEvent } from "@/components/providers/tracking-provider";

export function BuyNowButton({
  productId,
  productName,
  disabled = false,
}: {
  productId: string;
  productName: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleBuyNow() {
    if (disabled) return;
    setLoading(true);
    try {
      trackClientEvent("add_to_cart", productId);
      const buyParam = `${encodeURIComponent(productId)}:1`;
      // Kiểm tra đăng nhập trước — Mua ngay đi thẳng /checkout?buy=..., KHÔNG đụng vào giỏ hàng hiện có!
      const meRes = await fetch("/api/auth/me", { credentials: "include" }).catch(() => null);
      if (!meRes || meRes.status === 401) {
        toast.info(`Đăng nhập để mua ngay "${productName}" — giỏ hàng cũ vẫn được giữ nguyên!`);
        router.push(`/login?next=${encodeURIComponent(`/checkout?buy=${buyParam}`)}`);
        return;
      }
      const meJson = (await meRes.json().catch(() => null)) as {
        data?: { user?: unknown | null };
      } | null;
      if (!meJson?.data?.user) {
        toast.info(`Đăng nhập để mua ngay "${productName}"!`);
        router.push(`/login?next=${encodeURIComponent(`/checkout?buy=${buyParam}`)}`);
        return;
      }

      router.push(`/checkout?buy=${buyParam}`);
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={() => void handleBuyNow()}
      className="flex flex-1 flex-col items-center justify-center rounded-xl bg-[#E11D48] px-6 py-3 text-white shadow-sm transition-all hover:bg-[#BE123C] disabled:bg-slate-300 active:scale-[0.98] sm:min-w-[220px]"
    >
      <span className="inline-flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide">
        <CreditCard className="h-4 w-4" />
        {disabled ? "Tạm hết hàng" : loading ? "Đang chuyển..." : "MUA NGAY"}
      </span>
      <span className="mt-0.5 text-[11px] font-medium text-rose-100">
        Thanh toán ngay · Giao tận nơi
      </span>
    </button>
  );
}
