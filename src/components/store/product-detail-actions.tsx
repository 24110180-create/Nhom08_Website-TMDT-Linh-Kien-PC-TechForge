"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingCart, Wrench } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/providers/app-providers";
import { trackEvent } from "@/lib/tracker";

interface ProductDetailActionsProps {
  product: {
    id: string;
    sku: string;
    slug: string;
    name: string;
    brand: string;
    categoryCode: string;
    imageUrl: string | null;
    salePrice: number;
    stockQty: number;
  };
}

export function ProductDetailActions({ product }: ProductDetailActionsProps) {
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);

  useEffect(() => {
    trackEvent("product_view", {
      productId: product.id,
      metadata: { sku: product.sku, category: product.categoryCode },
    });
  }, [product.id, product.sku, product.categoryCode]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center rounded-lg border border-slate-800 bg-slate-950">
        <button
          type="button"
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          className="px-3 py-2 text-sm text-slate-300 hover:text-white"
        >
          −
        </button>
        <span className="min-w-8 text-center font-mono text-sm font-semibold">
          {qty}
        </span>
        <button
          type="button"
          onClick={() => setQty((q) => Math.min(product.stockQty || 10, q + 1))}
          className="px-3 py-2 text-sm text-slate-300 hover:text-white"
        >
          +
        </button>
      </div>

      <Button
        size="lg"
        disabled={product.stockQty <= 0}
        onClick={() => {
          addItem(
            {
              productId: product.id,
              sku: product.sku,
              slug: product.slug,
              name: product.name,
              brand: product.brand,
              categoryCode: product.categoryCode,
              imageUrl: product.imageUrl,
              salePrice: product.salePrice,
              stockQty: product.stockQty,
            },
            qty,
          );
          trackEvent("add_to_cart", {
            productId: product.id,
            metadata: { sku: product.sku, quantity: qty },
          });
          toast.success(`Đã thêm ${qty}× "${product.name}" vào giỏ hàng.`);
        }}
        className="gap-2 bg-cyan-500 font-bold text-slate-950 hover:bg-cyan-400"
      >
        <ShoppingCart className="h-4 w-4" />
        Thêm vào giỏ hàng
      </Button>

      <Link href={`/build-pc?add=${encodeURIComponent(product.id)}`}>
        <Button
          size="lg"
          variant="outline"
          className="gap-2 border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
        >
          <Wrench className="h-4 w-4" />
          Đưa vào Build PC Studio
        </Button>
      </Link>
    </div>
  );
}
