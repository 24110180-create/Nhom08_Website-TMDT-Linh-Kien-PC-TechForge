import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Cpu,
  Database,
  FileCheck2,
  Megaphone,
  ShieldAlert,
  ShoppingCart,
  Wrench,
} from "lucide-react";
import { Footer } from "@/components/layout/footer";
import { SystemStatusBar } from "@/components/layout/system-status-bar";

const CATEGORIES = [
  { code: "CPU", name: "Vi xử lý (CPU)", img: "/images/products/cpu.jpg" },
  { code: "MAINBOARD", name: "Bo mạch chủ", img: "/images/products/mainboard.jpg" },
  { code: "RAM", name: "Bộ nhớ RAM", img: "/images/products/ram.jpg" },
  { code: "VGA", name: "Card đồ họa (VGA)", img: "/images/products/vga.jpg" },
  { code: "SSD", name: "Ổ cứng SSD NVMe", img: "/images/products/ssd.jpg" },
  { code: "PSU", name: "Nguồn máy tính", img: "/images/products/psu.jpg" },
  { code: "CASE", name: "Vỏ máy tính (Case)", img: "/images/products/case.jpg" },
  { code: "COOLER", name: "Tản nhiệt CPU", img: "/images/products/cooler.jpg" },
];

const FLOW_STEPS = [
  {
    step: "01",
    title: "Sản phẩm & SEO",
    href: "/products",
    owner: "SV2 + SV1",
    desc: "Bộ lọc thông số kỹ thuật, Schema Markup JSON-LD & tracking nguồn UTM.",
    icon: Cpu,
  },
  {
    step: "02",
    title: "Build PC Studio",
    href: "/build-pc",
    owner: "SV2 + SV1",
    desc: "Lắp 8 linh kiện, check tương thích thời gian thực, AI Advisor & PDF ký số QR.",
    icon: Wrench,
  },
  {
    step: "03",
    title: "Giỏ hàng & Remarketing",
    href: "/cart",
    owner: "SV2",
    desc: "Voucher Remarketing theo phân khúc cấu hình & Email chăm sóc khách hàng.",
    icon: ShoppingCart,
  },
  {
    step: "04",
    title: "Checkout & VNPay",
    href: "/checkout",
    owner: "SV1 + SV2",
    desc: "Bản đồ Leaflet/OSM tính phí ship, trả góp 3–12 tháng & VNPay Sandbox.",
    icon: FileCheck2,
  },
  {
    step: "05",
    title: "Admin BI & Security",
    href: "/admin/dashboard",
    owner: "SV3 + SV1",
    desc: "5 biểu đồ ECharts tương tác (Network mua kèm, Lợi nhuận, Phễu) & SecurityLog.",
    icon: BarChart3,
  },
];

const ROUTE_MAP = [
  { route: "/products", owner: "SV2 / SV1", status: "Khung chờ", note: "Catalog + Bộ lọc thông số kỹ thuật" },
  { route: "/products/[slug]", owner: "SV2 / SV1", status: "Khung chờ", note: "Chi tiết SP + Schema JSON-LD + Mua kèm" },
  { route: "/build-pc", owner: "SV2 / SV1", status: "Khung chờ", note: "Studio 8 slot + checkPcCompatibility + PDF QR" },
  { route: "/build-pc/[shareCode]", owner: "SV2", status: "Khung chờ", note: "Link chia sẻ cấu hình (User-generated traffic)" },
  { route: "/cart", owner: "SV2", status: "Khung chờ", note: "Giỏ hàng + Voucher Remarketing theo phân khúc" },
  { route: "/checkout", owner: "SV1 / SV2", status: "Khung chờ", note: "Bản đồ ship + Trả góp + VNPay Sandbox + Email" },
  { route: "/orders", owner: "SV2 / SV1", status: "Khung chờ", note: "Đơn hàng của tôi & theo dõi trạng thái (CUSTOMER)" },
  { route: "/verify-quote", owner: "SV1 / SV2", status: "Khung chờ", note: "Xác thực chữ ký số RSA/SHA-256 từ mã QR" },
  { route: "/login & /register", owner: "SV1 / SV2", status: "Khung chờ", note: "Auth JWT HttpOnly + Rate limit chống brute-force" },
  { route: "/admin/dashboard", owner: "SV3", status: "Cockpit", note: "BI Dashboard 5 biểu đồ ECharts + Cross-filter + SecurityLog" },
  { route: "/admin/products & /orders", owner: "SV3 / SV1", status: "Khung chờ", note: "Quản trị sản phẩm, tồn kho, đơn hàng (STAFF/ADMIN)" },
];

export default function HomePage() {
  return (
    <div className="flex min-h-[calc(100vh-5rem)] flex-col">
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-16 px-4 py-10 sm:px-6 lg:py-14">
        {/* Double-Bezel Editorial Split Hero */}
        <section className="rounded-[2rem] bg-white/[0.025] p-1.5 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.85)] ring-1 ring-white/10">
          <div className="grid gap-8 rounded-[calc(2rem-0.375rem)] bg-[#0c0e15] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:p-10 lg:grid-cols-12 lg:items-center">
            {/* Left Copy */}
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-sky-300">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                Đồ án TMĐT (ECOM430984) · Nhóm 08 · Đề tài A-3
              </div>

              <h1 className="text-balance text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-white sm:text-5xl">
                TechForge PC — Nền tảng phần cứng &amp;{" "}
                <span className="text-sky-400">Build PC Studio</span>
              </h1>

              <p className="max-w-[60ch] text-sm leading-relaxed text-slate-300 sm:text-base">
                Khung kiến trúc chuẩn trên nhánh <code className="text-sky-300">main</code>:
                CSDL MySQL 8.0, hợp đồng API thống nhất và đầy đủ các trang khung trực quan
                để <strong className="font-semibold text-white">SV1 – SV2 – SV3</strong>{" "}
                tách nhánh phát triển song song và ghép nối chính xác.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/build-pc"
                  className="group inline-flex items-center gap-2.5 rounded-full bg-sky-400 py-2 pr-2 pl-5 text-sm font-semibold text-slate-950 shadow-[0_12px_32px_-10px_rgba(56,189,248,0.65)] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-sky-300 active:scale-[0.98]"
                >
                  <span>Mở khung Build PC Studio</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/15 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                  </span>
                </Link>

                <Link
                  href="/admin/dashboard"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-sm font-medium text-slate-100 transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-sky-400/40 hover:bg-white/[0.08] active:scale-[0.98]"
                >
                  <BarChart3 className="h-4 w-4 text-sky-400" strokeWidth={1.75} />
                  Xem khung BI Cockpit
                </Link>

                <Link
                  href="/products"
                  className="px-3 py-2 text-sm font-medium text-slate-400 transition hover:text-white"
                >
                  Khung Cửa hàng →
                </Link>
              </div>

              <SystemStatusBar />
            </div>

            {/* Right Hardware Visual Bento */}
            <div className="grid grid-cols-2 gap-3 lg:col-span-5">
              {[
                { label: "VGA Flagship", code: "GPU / 4K", img: "/images/products/vga.jpg", href: "/products?category=VGA" },
                { label: "Processor", code: "AM5 / LGA1851", img: "/images/products/cpu.jpg", href: "/products?category=CPU" },
                { label: "Motherboard", code: "PCIe 5.0 / DDR5", img: "/images/products/mainboard.jpg", href: "/products?category=MAINBOARD" },
                { label: "Liquid Cooling", code: "360mm AIO", img: "/images/products/cooler.jpg", href: "/products?category=COOLER" },
              ].map((card) => (
                <Link
                  key={card.label}
                  href={card.href}
                  className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#121520] p-1.5 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-sky-400/40"
                >
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#07080d]">
                    <Image
                      src={card.img}
                      alt={card.label}
                      fill
                      sizes="(max-width: 1024px) 50vw, 20vw"
                      className="object-cover opacity-80 transition duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105 group-hover:opacity-100"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#07080d] via-transparent to-transparent" />
                    <div className="absolute inset-x-2.5 bottom-2.5">
                      <p className="font-mono text-[10px] tracking-wider text-sky-300">
                        {card.code}
                      </p>
                      <p className="text-xs font-semibold text-white">{card.label}</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* End-to-End 5-Step Flow */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-sky-400">
                End-to-End Architecture
              </span>
              <h2 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-white">
                Luồng nghiệp vụ đầu–cuối (5 chặng bắt buộc)
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Bấm vào từng chặng để xem khung giao diện &amp; checklist cần điền
            </p>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            {FLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.step}
                  href={item.href}
                  className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0c0e15] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:border-sky-400/40 hover:bg-[#121520]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="tabular-nums font-mono text-[11px] font-bold text-sky-400">
                        {item.step}
                      </span>
                      <Icon
                        className="h-4 w-4 text-slate-500 transition-colors group-hover:text-sky-300"
                        strokeWidth={1.75}
                      />
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      {item.desc}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                    <span className="font-mono text-[10px] text-slate-300">
                      {item.owner}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-500 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-sky-300" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 3 Role Pillars (Double-Bezel unified palette) */}
        <section className="grid gap-4 md:grid-cols-3">
          {[
            {
              role: "SV1",
              title: "Backend, Services & Security",
              icon: Database,
              desc: "CSDL MySQL 8.0 (database/schema.sql), API chuẩn apiSuccess/apiError, thuật toán tương thích, VNPay Sandbox, PDF ký số RSA + QR, bản đồ ship, JWT/RBAC/Rate Limit & SecurityLog.",
            },
            {
              role: "SV2",
              title: "Frontend & Digital Marketing",
              icon: Megaphone,
              desc: "Giao diện Storefront & Build PC Studio Responsive, Technical SEO (robots.ts, sitemap.ts, Schema Markup JSON-LD + Google Lighthouse), tracking EVENT_NAMES & UTM_SOURCES, chia sẻ cấu hình & Remarketing/Email.",
            },
            {
              role: "SV3",
              title: "Data & Interactive Dashboard",
              icon: ShieldAlert,
              desc: "Seed chuẩn theo đề bài (50–100 sản phẩm, 200–500 giao dịch trong 3–6 tháng, EventLog, SecurityLog); xây dựng /api/analytics & 5 biểu đồ ECharts (Network mua kèm, Lợi nhuận, Phễu Build PC, UTM, Security Ops).",
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.role}
                className="rounded-2xl bg-white/[0.02] p-1.5 ring-1 ring-white/10"
              >
                <div className="flex h-full flex-col rounded-xl bg-[#0c0e15] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                  <div className="flex items-center justify-between">
                    <span className="rounded-md border border-sky-400/30 bg-sky-400/10 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-300">
                      {pillar.role}
                    </span>
                    <Icon className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
                  </div>
                  <h3 className="mt-3 text-base font-bold tracking-tight text-white">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {pillar.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </section>

        {/* 8 Hardware Categories */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold tracking-[-0.02em] text-white">
                8 Danh mục linh kiện phần cứng
              </h2>
              <p className="text-xs text-slate-400">
                Ảnh studio sẵn có trong <code className="text-sky-400">public/images/products/</code>
              </p>
            </div>
            <Link
              href="/products"
              className="text-xs font-medium text-sky-400 transition hover:text-sky-300"
            >
              Mở khung danh mục →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.code}
                href={`/products?category=${cat.code}`}
                className="group rounded-2xl bg-white/[0.02] p-1 ring-1 ring-white/10 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:ring-sky-400/40"
              >
                <div className="overflow-hidden rounded-xl bg-[#0c0e15]">
                  <div className="relative aspect-square overflow-hidden bg-[#07080d]">
                    <Image
                      src={cat.img}
                      alt={cat.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 12vw"
                      className="object-cover opacity-80 transition duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105 group-hover:opacity-100"
                    />
                  </div>
                  <div className="p-2.5 text-center">
                    <p className="font-mono text-[10px] font-bold tracking-wider text-sky-400">
                      {cat.code}
                    </p>
                    <p className="mt-0.5 truncate text-xs font-medium text-slate-200">
                      {cat.name}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Route & Status Matrix */}
        <section className="rounded-2xl bg-white/[0.02] p-1.5 ring-1 ring-white/10">
          <div className="rounded-xl bg-[#0c0e15] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-white">
                Ma trận các trang khung trên nhánh <code className="text-sky-400">main</code>
              </h2>
              <span className="tabular-nums font-mono text-[11px] text-slate-400">
                11 routes · Ready for parallel dev
              </span>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 pr-4 font-semibold">Đường dẫn</th>
                    <th className="py-2.5 pr-4 font-semibold">Phụ trách</th>
                    <th className="py-2.5 pr-4 font-semibold">Trạng thái</th>
                    <th className="py-2.5 font-semibold">Nội dung cần hoàn thiện</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-slate-300">
                  {ROUTE_MAP.map((row) => (
                    <tr
                      key={row.route}
                      className="transition-colors hover:bg-white/[0.02]"
                    >
                      <td className="py-2.5 pr-4 font-mono text-sky-300">
                        {row.route}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-slate-200">
                        {row.owner}
                      </td>
                      <td className="py-2.5 pr-4">
                        <span
                          className={`inline-block rounded border px-2 py-0.5 font-mono text-[10px] font-medium ${
                            row.status === "Cockpit"
                              ? "border-sky-400/35 bg-sky-400/10 text-sky-300"
                              : "border-white/10 bg-white/[0.04] text-slate-300"
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="py-2.5 text-slate-400">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
