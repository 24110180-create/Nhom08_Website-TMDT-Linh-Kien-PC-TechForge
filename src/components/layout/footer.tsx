import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white py-8 text-xs text-[#475569]">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
        <div className="space-y-1">
          <p className="font-bold text-[#0F172A]">
            TechForge PC — Website TMĐT Linh kiện PC &amp; Build PC Tự động
          </p>
          <p className="text-[11px] text-[#475569]">
            Đồ án cuối kỳ Thương mại Điện tử (ECOM430984) · MySQL 8.0 + Prisma + Next.js App Router
          </p>
        </div>
        <nav aria-label="Liên kết hệ thống" className="flex flex-wrap items-center gap-4 text-[11px]">
          <Link href="/products" className="hover:text-[#E11D48]">Linh kiện PC</Link>
          <Link href="/build-pc" className="hover:text-[#E11D48]">Build PC Studio</Link>
          <Link href="/verify-quote" className="hover:text-[#E11D48]">Xác thực PDF/QR</Link>
          <Link href="/api/health" className="font-mono hover:text-[#E11D48]">/api/health</Link>
          <Link href="/sitemap.xml" className="font-mono hover:text-[#E11D48]">sitemap.xml</Link>
        </nav>
      </div>
    </footer>
  );
}
