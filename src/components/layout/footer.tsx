import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-white/75 py-8 text-xs text-slate-500">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
        <div className="space-y-1">
          <p className="font-semibold text-slate-800">
            TechForge PC — Nhóm 08 · Đề tài A-3 (TMĐT ECOM430984)
          </p>
          <p className="text-[11px] text-slate-500">
            Kiến trúc nhánh <code className="font-mono text-blue-600">main</code> · MySQL 8.0 +
            Prisma 7 + Next.js 16 App Router
          </p>
        </div>

        <nav
          aria-label="Liên kết hệ thống"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-slate-600"
        >
          <Link href="/api/health" className="transition hover:text-blue-600">
            /api/health
          </Link>
          <Link href="/sitemap.xml" className="transition hover:text-blue-600">
            /sitemap.xml
          </Link>
          <Link href="/robots.txt" className="transition hover:text-blue-600">
            /robots.txt
          </Link>
          <Link href="/verify-quote" className="transition hover:text-blue-600">
            Xác thực báo giá
          </Link>
          <Link href="/orders" className="transition hover:text-blue-600">
            Đơn hàng của tôi
          </Link>
        </nav>
      </div>
    </footer>
  );
}
