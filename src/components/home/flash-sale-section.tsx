"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Flame } from "lucide-react";
import { ProductCard } from "@/components/store/product-card";
import type { FlashSaleActiveDTO } from "@/lib/catalog";

interface TimeLeft {
  hours: string;
  minutes: string;
  seconds: string;
  expired: boolean;
}

function computeTimeLeft(endAtIso: string): TimeLeft {
  const diffMs = Math.max(0, new Date(endAtIso).getTime() - Date.now());
  if (diffMs <= 0) {
    return { hours: "00", minutes: "00", seconds: "00", expired: true };
  }
  const totalSec = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
    expired: false,
  };
}

export function FlashSaleSection({ flashSale }: { flashSale: FlashSaleActiveDTO }) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);

  useEffect(() => {
    const update = () => setTimeLeft(computeTimeLeft(flashSale.endAt));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [flashSale.endAt]);

  if (!flashSale.items.length) return null;

  return (
    <section
      aria-labelledby="flash-sale-heading"
      className="overflow-hidden rounded-2xl border border-rose-200 bg-gradient-to-br from-slate-900 via-slate-900 to-rose-950 p-5 shadow-md sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E11D48] px-3 py-1 font-mono text-xs font-extrabold uppercase tracking-wider text-white shadow-sm">
            <Flame className="h-4 w-4 animate-pulse" />
            Flash Sale
          </span>
          <h2 id="flash-sale-heading" className="text-lg font-extrabold text-white sm:text-xl">
            {flashSale.name}
          </h2>
        </div>

        {/* Countdown Timer */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-300">
            {timeLeft?.expired ? "Đã kết thúc" : "Kết thúc sau:"}
          </span>
          <div className="flex items-center gap-1 font-mono text-sm font-extrabold tabular-nums">
            <span className="min-w-[2.25rem] rounded-lg bg-white px-2 py-1 text-center text-[#0F172A]">
              {timeLeft ? timeLeft.hours : "--"}
            </span>
            <span className="text-rose-400">:</span>
            <span className="min-w-[2.25rem] rounded-lg bg-white px-2 py-1 text-center text-[#0F172A]">
              {timeLeft ? timeLeft.minutes : "--"}
            </span>
            <span className="text-rose-400">:</span>
            <span className="min-w-[2.25rem] rounded-lg bg-[#E11D48] px-2 py-1 text-center text-white">
              {timeLeft ? timeLeft.seconds : "--"}
            </span>
          </div>
          <Link
            href="/products?sort=discount"
            className="ml-2 inline-flex items-center gap-1 text-xs font-bold text-rose-300 hover:text-white"
          >
            Xem tất cả
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Product Grid — 2 cột gọn đẹp trên Mobile, 4 cột trên Desktop */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5 sm:gap-4 lg:grid-cols-4">
        {flashSale.items.slice(0, 4).map((item) => (
          <ProductCard
            key={item.id}
            product={{
              ...item.product,
              flashSale: {
                salePrice: item.salePrice,
                stockLimit: item.stockLimit,
                soldCount: item.soldCount,
                endAt: flashSale.endAt,
              },
            }}
            showFlashProgress={{
              soldCount: item.soldCount,
              stockLimit: item.stockLimit,
            }}
          />
        ))}
      </div>
    </section>
  );
}
