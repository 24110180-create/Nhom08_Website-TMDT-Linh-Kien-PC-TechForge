import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950/90 py-8 text-xs text-slate-400">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="font-semibold text-slate-200">
            TechForge PC — Nhóm 08 (Đề tài A-3: TMĐT ECOM430984)
          </p>
          <p className="mt-1 text-slate-500">
            Khung xương nhánh <code className="text-cyan-400">main</code> · MySQL 8.0 +
            Prisma 7 + Next.js 16 App Router
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/api/health" className="hover:text-cyan-400">
            /api/health
          </Link>
          <Link href="/sitemap.xml" className="hover:text-cyan-400">
            /sitemap.xml
          </Link>
          <Link href="/robots.txt" className="hover:text-cyan-400">
            /robots.txt
          </Link>
          <Link href="/verify-quote" className="hover:text-cyan-400">
            Xác thực báo giá
          </Link>
          <Link href="/orders" className="hover:text-cyan-400">
            Đơn hàng của tôi
          </Link>
        </div>
      </div>
    </footer>
  );
}
