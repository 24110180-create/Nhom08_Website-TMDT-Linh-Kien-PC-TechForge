import Link from "next/link";

export default function VerifyQuotePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-8">
        <span className="rounded-md bg-rose-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#E11D48]">
          BƯỚC 3
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A]">
          Xác thực Chứng từ Điện tử PDF / QR (SHA-256 &amp; HMAC-SHA256)
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Trang `/verify-document` &amp; `/verify-quote` kiểm chứng mã chứng từ sẽ được hoàn thiện ở Bước 3.
        </p>
        <Link href="/" className="mt-5 inline-block text-xs font-bold text-[#E11D48] hover:underline">
          ← Về Trang chủ
        </Link>
      </div>
    </div>
  );
}
