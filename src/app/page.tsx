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
    title: "Catalog & Tương thích",
    href: "/products",
    owner: "SV2 + SV1",
    desc: "Khám phá 8 nhóm linh kiện, lọc thông số kỹ thuật & Schema JSON-LD.",
    icon: Cpu,
  },
  {
    step: "02",
    title: "Build PC Studio",
    href: "/build-pc",
    owner: "SV2 + SV1",
    desc: "8 slot linh kiện, check Socket/RAM/PSU tự động, chia sẻ link & xuất PDF QR.",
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
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-20 px-4 py-12 sm:px-6 lg:py-16">
        {/* Editorial Split Hero — Clean Porcelain Canvas + Framed Hardware Bento */}
        <section className="grid gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left Copy */}
          <div className="space-y-7 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1 font-mono text-[11px] font-medium tracking-wide text-slate-600 shadow-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              Đồ án TMĐT (ECOM430984) · Nhóm 08 · Đề tài A-3
            </div>

            <h1 className="text-balance text-4xl font-extrabold leading-[1.08] tracking-[-0.035em] text-slate-950 sm:text-5xl lg:text-[3.35rem]">
              Nền tảng phần cứng &amp;{" "}
              <span className="text-blue-600">Build PC Studio</span>
            </h1>

            <p className="max-w-[56ch] text-base leading-relaxed text-slate-600">
              Bộ khung kiến trúc chuẩn trên nhánh{" "}
              <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-900">
                main
              </code>
              : CSDL MySQL 8.0, hợp đồng API thống nhất và đầy đủ trang chờ trực quan để{" "}
              <strong className="font-semibold text-slate-900">SV1 – SV2 – SV3</strong>{" "}
              tách nhánh phát triển song song.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/build-pc"
                className="group inline-flex items-center gap-2.5 rounded-full bg-slate-900 py-2 pr-2 pl-5 text-sm font-semibold text-white shadow-[0_14px_30px_-10px_rgba(15,23,42,0.45)] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-blue-600 active:scale-[0.98]"
              >
                <span>Mở khung Build PC Studio</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                </span>
              </Link>

              <Link
                href="/admin/dashboard"
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-blue-300 hover:text-blue-700 active:scale-[0.98]"
              >
                <BarChart3 className="h-4 w-4 text-blue-600" strokeWidth={1.75} />
                Xem khung BI Cockpit
              </Link>

              <Link
                href="/products"
                className="px-3 py-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
              >
                Khung Cửa hàng →
              </Link>
            </div>

            <div className="pt-1">
              <SystemStatusBar />
            </div>
          </div>

          {/* Right Double-Bezel Hardware Showcase Bento */}
          <div className="rounded-[2rem] bg-slate-900/[0.035] p-2 ring-1 ring-slate-900/[0.07] lg:col-span-6">
            <div className="grid grid-cols-2 gap-3 rounded-[calc(2rem-0.5rem)] bg-white p-3.5 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.16)]">
              {[
                { label: "VGA Flagship", code: "GPU / 4K", img: "/images/products/vga.jpg", href: "/products?category=VGA" },
                { label: "Processor", code: "AM5 / LGA1851", img: "/images/products/cpu.jpg", href: "/products?category=CPU" },
                { label: "Motherboard", code: "PCIe 5.0 / DDR5", img: "/images/products/mainboard.jpg", href: "/products?category=MAINBOARD" },
                { label: "Liquid Cooling", code: "360mm AIO", img: "/images/products/cooler.jpg", href: "/products?category=COOLER" },
              ].map((card) => (
                <Link
                  key={card.label}
                  href={card.href}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-1.5 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-[0_12px_28px_-14px_rgba(37,99,235,0.28)]"
                >
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-white">
                    <Image
                      src={card.img}
                      alt={card.label}
                      fill
                      sizes="(max-width: 1024px) 50vw, 24vw"
                      className="object-cover transition duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105"
                    />
                    <div className="absolute inset-x-2 bottom-2 rounded-lg border border-white/60 bg-white/90 px-2.5 py-1.5 backdrop-blur-md">
                      <p className="font-mono text-[10px] font-semibold tracking-wider text-blue-600">
                        {card.code}
                      </p>
                      <p className="text-xs font-bold text-slate-900">{card.label}</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* End-to-End 5-Step Flow */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-600">
                End-to-End Architecture
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-[-0.025em] text-slate-950">
                Luồng nghiệp vụ đầu–cuối (5 chặng)
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Chọn từng chặng để mở khung giao diện &amp; checklist kỹ thuật
            </p>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            {FLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.step}
                  href={item.href}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.08)] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-[0_16px_32px_-16px_rgba(37,99,235,0.2)]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="tabular-nums font-mono text-xs font-bold text-blue-600">
                        {item.step}
                      </span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F6F7FB] text-slate-500 transition-colors group-hover:bg-blue-50 group-hover:text-blue-600">
                        <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </span>
                    </div>
                    <h3 className="mt-4 text-sm font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                      {item.desc}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="font-mono text-[11px] font-medium text-slate-600">
                      {item.owner}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-blue-600" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Role Division (Asymmetric Lead Card + Paired Pillars) */}
        <section className="space-y-6">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-orange-600">
              Parallel Engineering Split
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-[-0.025em] text-slate-950">
              Phân chia 3 mũi phát triển độc lập
            </h2>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            {[
              {
                role: "SV1",
                title: "Backend, Services & Security",
                icon: Database,
                span: "lg:col-span-4",
                accent: "text-blue-700 bg-blue-50 border-blue-200/80",
                desc: "CSDL MySQL 8.0 (database/schema.sql), API chuẩn apiSuccess/apiError, thuật toán tương thích, VNPay Sandbox, PDF ký số RSA + QR, bản đồ ship, JWT/RBAC/Rate Limit & SecurityLog.",
              },
              {
                role: "SV2",
                title: "Frontend & Digital Marketing",
                icon: Megaphone,
                span: "lg:col-span-4",
                accent: "text-orange-700 bg-orange-50 border-orange-200/80",
                desc: "Giao diện Storefront & Build PC Studio Responsive, Technical SEO (robots.ts, sitemap.ts, Schema Markup JSON-LD + Google Lighthouse), tracking EVENT_NAMES & UTM_SOURCES, chia sẻ cấu hình & Remarketing/Email.",
              },
              {
                role: "SV3",
                title: "Data & Interactive Dashboard",
                icon: ShieldAlert,
                span: "lg:col-span-4",
                accent: "text-slate-800 bg-slate-100 border-slate-200",
                desc: "Seed chuẩn theo đề bài (50–100 sản phẩm, 200–500 giao dịch trong 3–6 tháng, EventLog, SecurityLog); xây dựng /api/analytics & 5 biểu đồ ECharts (Network mua kèm, Lợi nhuận, Phễu Build PC, UTM, Security Ops).",
              },
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.role}
                  className={`rounded-3xl bg-slate-900/[0.03] p-1.5 ring-1 ring-slate-900/[0.06] ${pillar.span}`}
                >
                  <div className="flex h-full flex-col rounded-[calc(1.5rem-0.375rem)] bg-white p-6 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.08)]">
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-bold ${pillar.accent}`}
                      >
                        {pillar.role}
                      </span>
                      <Icon className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
                    </div>
                    <h3 className="mt-4 text-base font-bold tracking-tight text-slate-900">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {pillar.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 8 Hardware Categories */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold tracking-[-0.025em] text-slate-950">
                8 Danh mục linh kiện phần cứng
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Ảnh studio sẵn có trong{" "}
                <code className="font-mono text-blue-600">public/images/products/</code>
              </p>
            </div>
            <Link
              href="/products"
              className="text-xs font-semibold text-blue-600 transition hover:text-blue-700"
            >
              Mở khung danh mục →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.code}
                href={`/products?category=${cat.code}`}
                className="group overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-1.5 shadow-[0_4px_14px_-10px_rgba(15,23,42,0.08)] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:border-blue-300"
              >
                <div className="relative aspect-square overflow-hidden rounded-xl bg-[#F8FAFC]">
                  <Image
                    src={cat.img}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 12vw"
                    className="object-cover transition duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105"
                  />
                </div>
                <div className="px-1.5 pt-2.5 pb-1 text-center">
                  <p className="font-mono text-[10px] font-bold tracking-wider text-blue-600">
                    {cat.code}
                  </p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-slate-800">
                    {cat.name}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Route & Status Matrix */}
        <section className="rounded-3xl bg-slate-900/[0.03] p-1.5 ring-1 ring-slate-900/[0.06]">
          <div className="rounded-[calc(1.5rem-0.375rem)] bg-white p-6 shadow-[0_12px_30px_-16px_rgba(15,23,42,0.08)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-950">
                Ma trận trang khung trên nhánh{" "}
                <code className="font-mono text-blue-600">main</code>
              </h2>
              <span className="tabular-nums font-mono text-[11px] font-medium text-slate-500">
                11 routes · Ready for parallel dev
              </span>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">Đường dẫn</th>
                    <th className="py-2.5 pr-4 font-semibold">Phụ trách</th>
                    <th className="py-2.5 pr-4 font-semibold">Trạng thái</th>
                    <th className="py-2.5 font-semibold">Nội dung cần hoàn thiện</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {ROUTE_MAP.map((row) => (
                    <tr key={row.route} className="transition-colors hover:bg-slate-50">
                      <td className="py-3 pr-4 font-mono font-medium text-blue-600">
                        {row.route}
                      </td>
                      <td className="py-3 pr-4 font-mono text-slate-800">{row.owner}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                            row.status === "Cockpit"
                              ? "border-blue-200 bg-blue-50 text-blue-700"
                              : "border-slate-200 bg-[#F6F7FB] text-slate-600"
                            }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="py-3 text-slate-600">{row.note}</td>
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
