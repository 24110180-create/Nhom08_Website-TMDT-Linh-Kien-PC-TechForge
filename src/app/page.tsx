import Link from "next/link";
import {
  ArrowRight,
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
    desc: "Danh mục lọc thông số, chi tiết SP gắn Schema Markup JSON-LD & tracking UTM.",
    icon: Cpu,
  },
  {
    step: "02",
    title: "Build PC Studio",
    href: "/build-pc",
    owner: "SV2 + SV1",
    desc: "Chọn 8 linh kiện, check tương thích thời gian thực, AI gợi ý & xuất PDF ký số QR.",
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
    desc: "5 biểu đồ ECharts (Network mua kèm, Lợi nhuận, Phễu, UTM) & SecurityLog.",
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
  { route: "/admin/dashboard", owner: "SV3", status: "Khung chờ", note: "BI Dashboard 5 biểu đồ ECharts + Cross-filter + SecurityLog" },
  { route: "/admin/products & /orders", owner: "SV3 / SV1", status: "Khung chờ", note: "Quản trị sản phẩm, tồn kho, đơn hàng (STAFF/ADMIN)" },
];

export default function HomePage() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col">
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-12 px-4 py-10 sm:px-6">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-cyan-950/30 p-6 sm:p-10">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs text-cyan-300">
              ĐỒ ÁN TMĐT (ECOM430984) · NHÓM 08 · ĐỀ TÀI A-3
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
              TechForge PC — Khung điều phối &amp; Kiến trúc hệ thống
            </h1>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              Đây là khung giao diện chuẩn trên nhánh <code className="text-cyan-300">main</code>.
              Mỗi trang đã có sẵn bố cục, API contract và checklist yêu cầu để{" "}
              <strong className="text-white">SV1 – SV2 – SV3</strong> tách nhánh code song song
              và lắp ráp lại mượt mà.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/build-pc"
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                <Wrench className="h-4 w-4" />
                Mở khung Build PC Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-cyan-500/50 hover:text-white"
              >
                Xem khung Cửa hàng
              </Link>
              <Link
                href="/admin/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
              >
                <BarChart3 className="h-4 w-4" />
                Mở khung Admin BI
              </Link>
            </div>
          </div>

          <div className="mt-6">
            <SystemStatusBar />
          </div>
        </section>

        {/* End-to-End Demo Flow */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-white">
                Luồng nghiệp vụ đầu–cuối (bấm từng bước để xem khung việc cần làm)
              </h2>
              <p className="text-xs text-slate-400">
                Khớp kịch bản Demo bắt buộc: UTM → Xem SP → Build PC → Khuyến mãi → Thanh toán → Dashboard
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {FLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.step}
                  href={item.href}
                  className="group rounded-2xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-cyan-500/50 hover:bg-slate-900"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-cyan-400">
                      BƯỚC {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-slate-400 transition group-hover:text-cyan-300" />
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {item.desc}
                  </p>
                  <span className="mt-3 inline-block rounded border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                    {item.owner}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 3 Role pillars + Data requirement */}
        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-cyan-500/30 bg-slate-900/60 p-5">
            <div className="flex items-center gap-2 text-cyan-300">
              <Database className="h-5 w-5" />
              <h3 className="font-bold">SV1 · Backend, Services &amp; Security</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              CSDL MySQL 8.0 (`database/schema.sql`), API chuẩn `apiSuccess/apiError`,
              kiểm tra tương thích (`src/lib/compatibility.ts`), VNPay Sandbox, PDF ký số RSA + QR,
              bản đồ ship, JWT/RBAC/Rate Limit &amp; `SecurityLog`.
            </p>
          </div>
          <div className="rounded-2xl border border-violet-500/30 bg-slate-900/60 p-5">
            <div className="flex items-center gap-2 text-violet-300">
              <Megaphone className="h-5 w-5" />
              <h3 className="font-bold">SV2 · Frontend &amp; Digital Marketing</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Giao diện Storefront &amp; Build PC Studio Responsive, Technical SEO (`robots.ts`,
              `sitemap.ts`, Schema Markup JSON-LD + Google Lighthouse), tracking `EVENT_NAMES` &amp;
              `UTM_SOURCES`, chia sẻ cấu hình &amp; Remarketing/Email.
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/60 p-5">
            <div className="flex items-center gap-2 text-emerald-300">
              <ShieldAlert className="h-5 w-5" />
              <h3 className="font-bold">SV3 · Data &amp; Interactive Dashboard</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Seed chuẩn theo đề bài (**50–100 sản phẩm**, **200–500 giao dịch trong 3–6 tháng**,
              `EventLog`, `SecurityLog`); xây dựng `/api/analytics` &amp; 5 biểu đồ ECharts
              (Network mua kèm, Lợi nhuận danh mục, Phễu Build PC, UTM, SecurityLog).
            </p>
          </div>
        </section>

        {/* 8 Hardware Categories with real assets */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">
              8 Danh mục linh kiện (tài nguyên ảnh sẵn trong <code className="text-cyan-400">public/images/products/</code>)
            </h2>
            <Link href="/products" className="text-xs font-medium text-cyan-400 hover:underline">
              Đi tới khung danh mục →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.code}
                href={`/products?category=${cat.code}`}
                className="group overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70 transition hover:border-cyan-500/50"
              >
                <div className="aspect-square overflow-hidden bg-slate-950">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cat.img}
                    alt={cat.name}
                    className="h-full w-full object-cover opacity-85 transition duration-300 group-hover:scale-105 group-hover:opacity-100"
                  />
                </div>
                <div className="p-2.5 text-center">
                  <p className="font-mono text-[11px] font-bold text-cyan-400">{cat.code}</p>
                  <p className="truncate text-xs text-slate-300">{cat.name}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Route assignment matrix */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h2 className="text-base font-bold text-white">
            Bảng tổng hợp các trang khung trên nhánh <code className="text-cyan-400">main</code>
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-4 font-semibold">Đường dẫn</th>
                  <th className="py-2 pr-4 font-semibold">Phụ trách</th>
                  <th className="py-2 pr-4 font-semibold">Trạng thái</th>
                  <th className="py-2 font-semibold">Nội dung cần hoàn thiện</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-300">
                {ROUTE_MAP.map((row) => (
                  <tr key={row.route}>
                    <td className="py-2.5 pr-4 font-mono text-cyan-300">{row.route}</td>
                    <td className="py-2.5 pr-4 font-mono">{row.owner}</td>
                    <td className="py-2.5 pr-4">
                      <span className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-300">
                        {row.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-slate-400">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
