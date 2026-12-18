"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCart, type CartItem } from "@/components/providers/app-providers";

interface SharedBuildActionsProps {
  shareCode: string;
  items: Array<{ item: Omit<CartItem, "quantity">; quantity: number }>;
}

export function SharedBuildActions({ shareCode, items }: SharedBuildActionsProps) {
  const router = useRouter();
  const { addItems } = useCart();

  return (
    <div className="flex flex-wrap gap-3">
      <Link href={`/build-pc?clone=${encodeURIComponent(shareCode)}`}>
        <Button
          size="lg"
          variant="outline"
          className="gap-2 border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
        >
          <Copy className="h-4 w-4" />
          Clone vào Studio để tùy biến
        </Button>
      </Link>

      <Button
        size="lg"
        onClick={() => {
          addItems(items);
          toast.success("Đã thêm toàn bộ cấu hình vào giỏ hàng!");
          router.push("/cart");
        }}
        className="gap-2 bg-emerald-500 font-bold text-slate-950 hover:bg-emerald-400"
      >
        <ShoppingCart className="h-4 w-4" />
        Mua cả bộ ngay
      </Button>
    </div>
  );
}
