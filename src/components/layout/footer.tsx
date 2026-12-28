import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.07] bg-[#07080d]/90 py-8 text-xs text-slate-400">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
        <div className="space-y-1">
          <p className="font-semibold text-slate-200">
            TechForge PC — Nhóm 08 · Đề tài A-3 (TMĐT ECOM430984)
          </p>
          <p className="text-[11px] text-slate-500">
            Kiến trúc nhánh <code className="text-sky-400">main</code> · MySQL 8.0 +
            Prisma 7 + Next.js 16 App Router
          </p>
        </div>

        <nav
          aria-label="Liên kết hệ thống"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px]"
        >
          <Link href="/api/health" className="transition hover:text-sky-300">
            /api/health
          </Link>
          <Link href="/sitemap.xml" className="transition hover:text-sky-300">
            /sitemap.xml
          </Link>
          <Link href="/robots.txt" className="transition hover:text-sky-300">
            /robots.txt
          </Link>
          <Link href="/verify-quote" className="transition hover:text-sky-300">
            Xác thực báo giá
          </Link>
          <Link href="/orders" className="transition hover:text-sky-300">
            Đơn hàng của tôi
          </Link>
        </nav>
      </div>
    </footer>
  );
}
