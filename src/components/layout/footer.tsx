import Link from "next/link";
import { Cpu, ShieldCheck, Wrench } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950 py-10 text-slate-400">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-3">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-slate-100">
            <Cpu className="h-5 w-5 text-cyan-400" />
            <span className="text-sm font-bold">
              Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge
            </span>
          </div>
          <p className="text-sm leading-relaxed text-slate-400">
            Hệ thống TMĐT Linh kiện PC &amp; Thiết bị công nghệ tích hợp công cụ Build PC
            kiểm tra tương thích phần cứng tự động, AI Advisor và báo giá PDF ký số RSA/SHA-256.
          </p>
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-semibold text-slate-200">Khám phá nhanh</p>
          <ul className="space-y-1.5">
            <li>
              <Link href="/products" className="hover:text-cyan-400">
                Danh mục 64+ Linh kiện PC
              </Link>
            </li>
            <li>
              <Link href="/build-pc" className="inline-flex items-center gap-1.5 hover:text-cyan-400">
                <Wrench className="h-3.5 w-3.5" />
                Build PC Studio &amp; AI Advisor
              </Link>
            </li>
            <li>
              <Link href="/verify-quote" className="inline-flex items-center gap-1.5 hover:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                Xác thực báo giá PDF ký số
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-semibold text-slate-200">Showroom &amp; Hỗ trợ</p>
          <p>01 Võ Văn Ngân, TP. Thủ Đức, TP. Hồ Chí Minh</p>
          <p className="font-mono text-xs text-cyan-400">
            Hotline: 1900 6868 • support@techforge.vn
          </p>
          <p className="text-xs text-slate-500">
            Đồ án TMĐT Đề tài A-3 • Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge
          </p>
        </div>
      </div>
    </footer>
  );
}
