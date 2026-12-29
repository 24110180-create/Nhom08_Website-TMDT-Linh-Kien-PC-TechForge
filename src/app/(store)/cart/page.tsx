import Link from "next/link";

export default function CartPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-8">
        <span className="rounded-md bg-rose-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#E11D48]">
          BƯỚC 4
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#0F172A]">Giỏ hàng &amp; Mã giảm giá</h1>
        <p className="mt-2 text-sm text-[#475569]">
          Giỏ hàng đồng bộ DB, áp Voucher và Remarketing Abandoned Cart sẽ được hoàn thiện ở Bước 4.
        </p>
        <Link href="/products" className="mt-5 inline-block text-xs font-bold text-[#E11D48] hover:underline">
          ← Tiếp tục chọn linh kiện
        </Link>
      </div>
    </div>
  );
}
