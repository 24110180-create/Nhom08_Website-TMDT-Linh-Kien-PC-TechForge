import { Suspense } from "react";
import Link from "next/link";

async function ProductDetailContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-8">
      <span className="rounded-md bg-rose-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#E11D48]">
        BƯỚC 2
      </span>
      <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A]">
        Chi tiết sản phẩm: <span className="font-mono text-base text-[#475569]">{slug}</span>
      </h1>
      <p className="mt-2 text-sm text-[#475569]">
        Thông số JSON specs, Verified Purchase Review và Schema Markup JSON-LD
        (Product / AggregateRating / BreadcrumbList) sẽ được triển khai ở Bước 2.
      </p>
      <Link href="/products" className="mt-5 inline-block text-xs font-bold text-[#E11D48] hover:underline">
        ← Quay lại Danh mục
      </Link>
    </div>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-white" />}>
        <ProductDetailContent params={params} />
      </Suspense>
    </div>
  );
}
