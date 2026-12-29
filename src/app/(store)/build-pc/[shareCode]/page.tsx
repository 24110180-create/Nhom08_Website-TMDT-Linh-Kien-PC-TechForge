import { Suspense } from "react";
import Link from "next/link";

async function SharedBuildContent({ params }: { params: Promise<{ shareCode: string }> }) {
  const { shareCode } = await params;
  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-8">
      <h1 className="text-xl font-extrabold text-[#0F172A]">
        Cấu hình chia sẻ: <span className="font-mono text-[#E11D48]">{shareCode}</span>
      </h1>
      <p className="mt-2 text-sm text-[#475569]">Hoàn thiện chi tiết ở Bước 3.</p>
      <Link href="/build-pc" className="mt-4 inline-block text-xs font-bold text-[#E11D48] hover:underline">
        ← Mở Build PC Studio
      </Link>
    </div>
  );
}

export default function SharedBuildPage({
  params,
}: {
  params: Promise<{ shareCode: string }>;
}) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-white" />}>
        <SharedBuildContent params={params} />
      </Suspense>
    </div>
  );
}
