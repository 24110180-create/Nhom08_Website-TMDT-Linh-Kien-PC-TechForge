import Link from "next/link";

export default function BuildPcPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-8">
        <span className="rounded-md bg-rose-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#E11D48]">
          BƯỚC 3
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A]">
          Công cụ Build PC Tự động (8 món lõi + 3 ngoại vi)
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Bảng chọn PCPartPicker style, 4 quy tắc kiểm tra tương thích (`src/lib/compatibility.ts`),
          Thanh đo PSU đa màu, 1-Click Preset Builds, Slide-over Drawer và Xuất PDF ký số QR sẽ được
          triển khai ở Bước 3.
        </p>
        <Link href="/" className="mt-5 inline-block rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-[#E11D48]">
          ← Về Trang chủ
        </Link>
      </div>
    </div>
  );
}
