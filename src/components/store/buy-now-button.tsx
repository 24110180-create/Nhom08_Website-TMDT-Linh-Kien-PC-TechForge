"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard } from "lucide-react";
import { toast } from "sonner";
import { trackClientEvent } from "@/components/providers/tracking-provider";

const LOCAL_CART_KEY = "tf_local_cart_v1";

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
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ productId, quantity: 1 }),
      });

      if (res.status === 401) {
        const raw = localStorage.getItem(LOCAL_CART_KEY);
        const list = raw ? (JSON.parse(raw) as Array<{ productId: string; quantity: number }>) : [];
        const existing = list.find((i) => i.productId === productId);
        if (existing) existing.quantity += 1;
        else list.push({ productId, quantity: 1 });
        localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(list));

        toast.info(`Đã giữ "${productName}" — đăng nhập để đi thẳng tới Thanh toán!`);
        router.push("/login?next=/checkout");
        return;
      }

      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể tiến hành thanh toán.");
        return;
      }

      router.push("/checkout");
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
