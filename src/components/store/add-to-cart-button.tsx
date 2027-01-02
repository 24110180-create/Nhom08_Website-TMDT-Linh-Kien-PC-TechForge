"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { trackClientEvent } from "@/components/providers/tracking-provider";

const LOCAL_CART_KEY = "tf_local_cart_v1";

export function AddToCartButton({
  productId,
  productName,
  disabled = false,
  className = "",
}: {
  productId: string;
  productName: string;
  disabled?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleAdd() {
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
        // Giữ tạm localStorage rồi đưa qua đăng nhập
        const raw = localStorage.getItem(LOCAL_CART_KEY);
        const list = raw ? (JSON.parse(raw) as Array<{ productId: string; quantity: number }>) : [];
        const existing = list.find((i) => i.productId === productId);
        if (existing) existing.quantity += 1;
        else list.push({ productId, quantity: 1 });
        localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(list));

        toast.info("Vui lòng đăng nhập để thêm vào giỏ hàng — sản phẩm đã được giữ tạm.");
        router.push("/login?next=/cart");
        return;
      }

      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Không thể thêm vào giỏ hàng.");
        return;
      }

      window.dispatchEvent(new Event("tf-cart-updated"));
      toast.success(`Đã thêm "${productName}" vào Giỏ hàng!`);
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
      onClick={handleAdd}
      className={
        className ||
        "inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-bold text-white transition-all hover:bg-slate-800 disabled:opacity-45 active:scale-95 sm:flex-none"
      }
    >
      <ShoppingCart className="h-4 w-4" />
      {loading ? "Đang thêm..." : "Thêm vào giỏ hàng"}
    </button>
  );
}
