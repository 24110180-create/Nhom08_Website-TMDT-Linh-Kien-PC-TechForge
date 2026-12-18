import { Suspense } from "react";
import type { Metadata } from "next";
import { VerifyQuoteClient } from "@/components/build-pc/verify-quote-client";

export const metadata: Metadata = {
  title: "Xác thực Báo giá PDF Ký số",
  description:
    "Kiểm tra tính toàn vẹn SHA-256 và chữ ký số RSA-2048 cho file PDF báo giá cấu hình PC của TechForge PC.",
};

async function VerifyQuoteLoader({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const sp = await searchParams;
  return <VerifyQuoteClient initialCode={sp.code || ""} />;
}

export default function VerifyQuotePage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          Xác thực Báo giá PDF Ký số RSA / SHA-256
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Quét mã QR trên file PDF báo giá hoặc nhập mã <code className="font-mono text-cyan-300">TFQ-...</code> để xác minh tính toàn vẹn dữ liệu trên máy chủ.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" />
        }
      >
        <VerifyQuoteLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
