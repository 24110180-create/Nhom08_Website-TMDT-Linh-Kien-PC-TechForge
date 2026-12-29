import { Suspense } from "react";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { VerifyDocumentClient } from "@/components/documents/verify-document-client";

export const metadata: Metadata = {
  title: "Xác thực Chứng từ PDF & Chữ ký số QR",
  description:
    "Quét mã QR hoặc nhập mã chứng từ để kiểm tra tính toàn vẹn SHA-256 & HMAC-SHA256 cho báo giá Build PC và hóa đơn điện tử TechForge PC.",
};

async function VerifyContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const code = typeof sp.code === "string" ? sp.code : "";
  return <VerifyDocumentClient initialCode={code} />;
}

export default function VerifyDocumentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#10B981] ring-1 ring-emerald-200">
          <ShieldCheck className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
            Xác thực Chứng từ Điện tử (QR &amp; Chữ ký số)
          </h1>
          <p className="mt-1 text-xs text-[#475569] sm:text-sm">
            Đối chiếu `SHA-256` payload hash và `HMAC-SHA256` signature lưu trong MySQL nhằm phát
            hiện mọi hành vi chỉnh sửa báo giá hoặc hóa đơn.
          </p>
        </div>
      </div>

      <Suspense fallback={<div className="h-44 animate-pulse rounded-2xl bg-white" />}>
        <VerifyContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
