"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ShoppingCart, Star } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCart } from "@/components/providers/app-providers";
import { formatVnd } from "@/lib/format";
import { trackEvent } from "@/lib/tracker";

export interface ProductCardItem {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  imageUrl: string | null;
  salePrice: number;
  stockQty: number;
  ratingAvg: number;
  reviewCount: number;
  categoryCode: string;
}

export function ProductCard({ product }: { product: ProductCardItem }) {
  const { addItem } = useCart();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="h-full"
    >
      <Card className="group flex h-full flex-col overflow-hidden border-slate-800/80 bg-slate-900/75 transition duration-200 hover:border-cyan-500/45 hover:shadow-[0_0_24px_rgba(6,182,212,0.12)]">
        <Link href={`/products/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-slate-950">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.imageUrl || `/images/products/${product.categoryCode.toLowerCase()}.jpg`}
            alt={product.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
          <div className="absolute left-3 top-3 flex items-center gap-1.5">
            <Badge className="border border-cyan-500/30 bg-slate-950/85 font-mono text-[10px] text-cyan-300">
              {product.categoryCode}
            </Badge>
            <Badge
              variant="outline"
              className="border-slate-700 bg-slate-950/85 text-[10px] text-slate-300"
            >
              {product.brand}
            </Badge>
          </div>
        </Link>

        <CardContent className="flex flex-1 flex-col justify-between gap-3 p-4">
          <div className="space-y-1.5">
            <Link
              href={`/products/${product.slug}`}
              className="line-clamp-2 text-sm font-semibold text-slate-100 transition hover:text-cyan-300"
            >
              {product.name}
            </Link>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1 text-amber-400">
                <Star className="h-3.5 w-3.5 fill-amber-400" />
                {product.ratingAvg.toFixed(1)}
              </span>
              <span>({product.reviewCount} đánh giá)</span>
              <span className="ml-auto font-mono text-[11px] text-emerald-400">
                Kho: {product.stockQty}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
            <div>
              <p className="font-mono text-base font-bold text-cyan-400">
                {formatVnd(product.salePrice)}
              </p>
            </div>
            <Button
              size="sm"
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
                  1,
                );
                trackEvent("add_to_cart", {
                  productId: product.id,
                  metadata: { sku: product.sku, quantity: 1 },
                });
                toast.success(`Đã thêm "${product.name}" vào giỏ hàng.`);
              }}
              className="h-8 gap-1.5 bg-cyan-500/15 text-xs font-semibold text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500 hover:text-slate-950"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              Thêm
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
