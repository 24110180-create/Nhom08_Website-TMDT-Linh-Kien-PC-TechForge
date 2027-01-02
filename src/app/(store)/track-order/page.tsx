import { Suspense } from "react";
import type { Metadata } from "next";
import { Truck } from "lucide-react";
import { TrackOrderClient } from "@/components/store/track-order-client";

export const metadata: Metadata = {
  title: "Tra cứu đơn hàng | TechForge PC",
  description: "Tra cứu tiến trình giao hàng trực tuyến bằng mã đơn TFO-...",
};

async function TrackOrderContent({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const sp = await searchParams;
  return <TrackOrderClient initialCode={sp.code ?? ""} />;
}

export default function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 px-3 py-8 sm:px-5 lg:px-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F172A] text-white">
          <Truck className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
            Tra cứu đơn hàng
          </h1>
          <p className="text-xs text-slate-500">
            Nhập mã đơn <b className="tabular-nums">TFO-...</b> để xem tiến trình xử lý &amp; liên kết hóa đơn điện tử PDF.
          </p>
        </div>
      </div>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-white" />}>
        <TrackOrderContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
