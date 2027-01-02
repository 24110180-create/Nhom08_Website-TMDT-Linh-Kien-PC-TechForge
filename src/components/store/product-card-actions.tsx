"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, Plus, Wrench } from "lucide-react";
import { toast } from "sonner";
import { trackClientEvent } from "@/components/providers/tracking-provider";

const LOCAL_CART_KEY = "tf_local_cart_v1";

function saveToLocalCart(productId: string) {
  const raw = localStorage.getItem(LOCAL_CART_KEY);
  const list = raw ? (JSON.parse(raw) as Array<{ productId: string; quantity: number }>) : [];
  const existing = list.find((i) => i.productId === productId);
  if (existing) existing.quantity += 1;
  else list.push({ productId, quantity: 1 });
  localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(list));
}

export function ProductCardActions({
  productId,
  productName,
  productSlug,
  outOfStock = false,
}: {
  productId: string;
  productName: string;
  productSlug: string;
  outOfStock?: boolean;
}) {
  const router = useRouter();
  const [busyMode, setBusyMode] = useState<"buy" | "cart" | null>(null);

  async function addItem(goCheckout: boolean) {
    if (outOfStock) return;
    setBusyMode(goCheckout ? "buy" : "cart");
    try {
      trackClientEvent("add_to_cart", productId);

      // "Mua ngay" đi thẳng thanh toán riêng 1 sản phẩm (?buy=...), KHÔNG ép thanh toán cả giỏ hàng!
      if (goCheckout) {
        const buyParam = `${encodeURIComponent(productId)}:1`;
        const meRes = await fetch("/api/auth/me", { credentials: "include" }).catch(() => null);
        const meJson = meRes && meRes.ok
          ? ((await meRes.json().catch(() => null)) as { data?: { user?: unknown | null } } | null)
          : null;
        if (!meJson?.data?.user) {
          toast.info("Đăng nhập để hoàn tất mua ngay sản phẩm này!");
          router.push(`/login?next=${encodeURIComponent(`/checkout?buy=${buyParam}`)}`);
          return;
        }
        router.push(`/checkout?buy=${buyParam}`);
        return;
      }

      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ productId, quantity: 1 }),
      });

      if (res.status === 401) {
        saveToLocalCart(productId);
        toast.info("Đã giữ tạm vào giỏ. Đăng nhập để đồng bộ & đặt hàng!");
        return;
      }

      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể thêm sản phẩm.");
        return;
      }

      window.dispatchEvent(new Event("tf-cart-updated"));
      toast.success(`Đã thêm "${productName}" vào giỏ hàng!`);
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setBusyMode(null);
    }
  }

  return (
    <div className="mt-2.5 flex items-center gap-1.5 sm:mt-3">
      <button
        type="button"
        disabled={outOfStock || busyMode !== null}
        onClick={() => void addItem(true)}
        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#E11D48] px-2 py-2 text-[11px] font-bold text-white shadow-xs transition-all hover:bg-[#BE123C] disabled:bg-slate-300 active:scale-95 sm:px-2.5 sm:text-xs"
      >
        <CreditCard className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">
          {outOfStock ? "Hết hàng" : busyMode === "buy" ? "Đang xử lý..." : "Mua ngay"}
        </span>
      </button>

      <button
        type="button"
        disabled={outOfStock || busyMode !== null}
        onClick={() => void addItem(false)}
        title="Thêm nhanh vào giỏ hàng"
        aria-label={`Thêm ${productName} vào giỏ hàng`}
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700 transition-all hover:bg-blue-600 hover:text-white disabled:opacity-40 active:scale-95"
      >
        <Plus className="h-4 w-4" />
      </button>

      <Link
        href={`/build-pc?add=${productSlug}`}
        title="Đưa vào Build PC"
        aria-label={`Đưa ${productName} vào Build PC`}
        className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] transition-all hover:border-rose-500/60 hover:bg-rose-50 hover:text-[#E11D48] active:scale-95 sm:inline-flex"
      >
        <Wrench className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
