import Link from "next/link";
import { Cpu, ShieldCheck, Truck, Wrench } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-14 border-t border-[#E2E8F0] bg-white text-[#475569]">
      <div className="mx-auto w-full max-w-[1600px] px-3 py-10 sm:px-5 lg:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E11D48] text-white">
                <Cpu className="h-4 w-4" />
              </span>
              <span className="text-sm font-extrabold tracking-tight text-[#0F172A]">
                TECHFORGE <span className="text-[#E11D48]">PC</span>
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-[#475569]">
              Chuyên linh kiện PC chính hãng &amp; công cụ Build PC tự động kiểm tra tương thích
              phần cứng, xuất báo giá PDF ký số QR và thanh toán điện tử.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
              Danh mục chính
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li><Link href="/products?category=CPU" className="hover:text-[#E11D48]">Vi xử lý (CPU)</Link></li>
              <li><Link href="/products?category=MAINBOARD" className="hover:text-[#E11D48]">Bo mạch chủ (Mainboard)</Link></li>
              <li><Link href="/products?category=VGA" className="hover:text-[#E11D48]">Card đồ họa (VGA)</Link></li>
              <li><Link href="/products?category=RAM" className="hover:text-[#E11D48]">RAM DDR4 / DDR5</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
              Công cụ &amp; Dịch vụ
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/build-pc" className="inline-flex items-center gap-1.5 hover:text-[#E11D48]">
                  <Wrench className="h-3.5 w-3.5 text-[#E11D48]" />
                  Build PC Tự động
                </Link>
              </li>
              <li>
                <Link href="/verify-document" className="inline-flex items-center gap-1.5 hover:text-[#E11D48]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
                  Xác thực chứng từ PDF / QR
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="inline-flex items-center gap-1.5 hover:text-[#E11D48]">
                  <Truck className="h-3.5 w-3.5 text-slate-600" />
                  Tính phí vận chuyển Leaflet Map
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
              Thông tin đồ án
            </h3>
            <p className="mt-3 text-xs leading-relaxed">
              Môn Thương mại Điện tử (<strong>ECOM430984</strong>) · Next.js App Router, Prisma ORM &amp;
              MySQL 8.0 InnoDB.
            </p>
            <div className="mt-3 flex flex-wrap gap-3 font-mono text-[11px]">
              <Link href="/sitemap.xml" className="text-[#475569] underline hover:text-[#E11D48]">
                sitemap.xml
              </Link>
              <Link href="/robots.txt" className="text-[#475569] underline hover:text-[#E11D48]">
                robots.txt
              </Link>
              <Link href="/api/health" className="text-[#475569] underline hover:text-[#E11D48]">
                /api/health
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-5 text-center text-[11px] text-[#475569]">
          © 2026 TechForge PC — Dữ liệu sản phẩm &amp; thanh toán phục vụ mô phỏng đồ án học phần.
        </div>
      </div>
    </footer>
  );
}
