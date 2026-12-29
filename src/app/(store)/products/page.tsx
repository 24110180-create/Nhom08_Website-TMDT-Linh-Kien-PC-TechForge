import Link from "next/link";

export default function ProductsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-8">
        <span className="rounded-md bg-rose-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#E11D48]">
          BƯỚC 2
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A]">
          Danh mục 11 nhóm Linh kiện PC &amp; Bộ lọc thông số
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Trang Danh mục kèm Mega Menu, bộ lọc đa tiêu chí theo JSON specs và Product Card
          chuẩn GearVN / Hoàng Hà PC sẽ được triển khai ngay ở Bước 2 sau khi bạn xác nhận Bước 1.
        </p>
        <Link
          href="/"
          className="mt-5 inline-block rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-[#E11D48]"
        >
          ← Về Trang chủ
        </Link>
      </div>
    </div>
  );
}
