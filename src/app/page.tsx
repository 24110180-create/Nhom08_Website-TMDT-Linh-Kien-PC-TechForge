import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight,
  ChevronRight,
  CreditCard,
  FileCheck2,
  LayoutGrid,
  MapPin,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import type { CategoryCode } from "@/generated/prisma/client";
import { CategoryProductRow } from "@/components/home/category-product-row";
import { CATEGORY_VISUALS, CategoryIcon } from "@/components/home/category-visuals";
import { FlashSaleSection } from "@/components/home/flash-sale-section";
import { ProductImage } from "@/components/shared/product-image";
import {
  getActiveCampaigns,
  getActiveFlashSale,
  getCategoriesWithCounts,
  queryProducts,
  type PublicProductDTO,
} from "@/lib/catalog";
import { CATEGORY_META } from "@/lib/specs-display";

const CORE_SIDEBAR_ORDER: CategoryCode[] = [
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
];

const PERIPHERAL_SIDEBAR_ORDER: CategoryCode[] = ["MONITOR", "KEYBOARD", "MOUSE"];

const QUICK_PRESETS = [
  { label: "Văn phòng ~13tr", tone: "hover:border-sky-400/60 hover:text-sky-200" },
  { label: "Gaming 1080p", tone: "hover:border-emerald-400/60 hover:text-emerald-200" },
  { label: "Đồ họa 2K", tone: "hover:border-amber-400/60 hover:text-amber-200" },
  { label: "Hi-End 4K", tone: "hover:border-rose-400/60 hover:text-rose-200" },
];

function SidebarCategoryItem({ code }: { code: CategoryCode }) {
  const visual = CATEGORY_VISUALS[code];
  return (
    <li>
      <a
        href={`#cat-${code.toLowerCase()}`}
        className={`group flex items-center justify-between rounded-xl border-l-[3px] border-l-transparent px-2 py-1.5 transition-all duration-150 ${visual.hoverBg}`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ring-1 transition-transform duration-150 group-hover:scale-105 ${visual.iconBg} ${visual.iconText} ${visual.ring}`}
          >
            <CategoryIcon code={code} className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[12px] font-bold leading-tight text-[#0F172A] transition-colors group-hover:text-[#0F172A]">
              {CATEGORY_META[code].label}
            </span>
            <span className="mt-0.5 block truncate text-[10px] leading-tight text-[#64748B]">
              {visual.subtitle}
            </span>
          </span>
        </span>
        <span className="ml-1.5 flex shrink-0 items-center gap-1">
          <span
            className={`rounded-md px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${visual.countBadge}`}
          >
            {visual.defaultCount}
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#E11D48]" />
        </span>
      </a>
    </li>
  );
}

async function HomeDynamicSections() {
  await connection();
  const [categories, flashSale, page1, page2, campaigns] = await Promise.all([
    getCategoriesWithCounts(),
    getActiveFlashSale(),
    queryProducts({ sort: "featured", limit: 48, page: 1 }),
    queryProducts({ sort: "featured", limit: 48, page: 2 }),
    getActiveCampaigns(),
  ]);

  const allProducts: PublicProductDTO[] = [
    ...page1.items,
    ...(page1.pagination.totalPages > 1 ? page2.items : []),
  ];

  // Gom toàn bộ 75+ linh kiện vào đúng 11 danh mục trượt ngang (không ẩn sản phẩm nào!)
  const groupedByCategory = new Map<CategoryCode, PublicProductDTO[]>();
  for (const p of allProducts) {
    const list = groupedByCategory.get(p.category.code) ?? [];
    list.push(p);
    groupedByCategory.set(p.category.code, list);
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 11 Danh mục strip — bấm cuộn thẳng tới đúng hàng trượt danh mục đó */}
      <section aria-labelledby="categories-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="categories-heading" className="text-base font-extrabold tracking-tight text-[#0F172A] sm:text-lg">
            Danh mục linh kiện &amp; thiết bị ({allProducts.length} sản phẩm)
          </h2>
          <Link href="/products" className="inline-flex items-center gap-1 text-xs font-bold text-[#E11D48] hover:underline">
            Xem tất cả
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-3 xl:grid-cols-11">
          {categories.map((cat) => (
            <a
              key={cat.id}
              href={`#cat-${cat.code.toLowerCase()}`}
              className="group overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-1.5 text-center transition-all hover:border-rose-500/60 hover:shadow-lg hover:shadow-rose-500/10 sm:p-2"
            >
              <div className="aspect-square overflow-hidden rounded-lg bg-[#F8FAFC]">
                <ProductImage
                  src={CATEGORY_META[cat.code].fallbackImg}
                  alt={cat.name}
                  categoryCode={cat.code}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <p className="mt-1.5 truncate text-[10px] font-bold text-[#0F172A] sm:text-[11px]">
                {CATEGORY_META[cat.code].shortLabel}
              </p>
              <p className="font-mono text-[9px] text-[#475569] sm:text-[10px]">{cat.productCount} SP</p>
            </a>
          ))}
        </div>
      </section>

      {/* Flash Sale Countdown */}
      {flashSale && <FlashSaleSection flashSale={flashSale} />}

      {/* HIỂN THỊ TOÀN BỘ 11 DANH MỤC DẠNG HÀNG TRƯỢT NGANG (Hoàng Hà PC / GearVN style) */}
      <div className="space-y-5 sm:space-y-6">
        {categories.map((cat) => {
          const catProducts = groupedByCategory.get(cat.code) ?? [];
          return (
            <CategoryProductRow
              key={cat.id}
              id={`cat-${cat.code.toLowerCase()}`}
              categoryCode={cat.code}
              title={CATEGORY_META[cat.code].label}
              products={catProducts}
            />
          );
        })}
      </div>

      {/* Bento Grid Preset Builds & Campaign UTM */}
      {campaigns.length > 0 && (
        <section aria-labelledby="campaigns-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="campaigns-heading" className="text-lg font-extrabold tracking-tight text-[#0F172A]">
              Chuyên trang Khuyến mãi &amp; Chiến dịch UTM
            </h2>
            <span className="font-mono text-[11px] font-semibold text-[#475569]">
              Theo dõi UTM Attribution
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {campaigns.map((c) => (
              <Link
                key={c.id}
                href={`/campaign/${c.slug}?utm_source=homepage&utm_medium=banner&utm_campaign=${c.utmCampaign}`}
                className="group relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-slate-900 shadow-xs transition-all hover:border-rose-500/60 hover:shadow-lg hover:shadow-rose-500/15"
              >
                <div className="relative aspect-[16/9]">
                  <ProductImage
                    src={c.bannerUrl}
                    alt={c.name}
                    className="h-full w-full object-cover opacity-55 transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-900/50 to-transparent" />
                  <div className="absolute inset-0 flex flex-col justify-between p-5">
                    <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#E11D48] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      <Sparkles className="h-3 w-3" />
                      {c.discountBadge}
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-white">{c.name}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-300">{c.description}</p>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6">
      {/* Hero Bento Grid (GearVN / Hoàng Hà PC style) */}
      <section aria-label="Banner nổi bật và danh mục nhanh" className="grid gap-4 lg:grid-cols-12">
        {/* Left Category Rail (Desktop) — Pro GearVN / Hoàng Hà PC style */}
        <aside className="hidden overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm lg:col-span-3 lg:flex lg:flex-col">
          {/* Gradient Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#0F172A] via-slate-900 to-[#E11D48] px-3.5 py-2.5 text-white">
            <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider">
              <LayoutGrid className="h-3.5 w-3.5 text-rose-300" />
              Danh mục linh kiện
            </span>
            <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px] font-bold backdrop-blur-xs">
              11 nhóm · 75 SP
            </span>
          </div>

          {/* Grouped Category Items */}
          <div className="flex-1 p-1.5">
            <div className="flex items-center justify-between px-2 pt-1 pb-1">
              <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400">
                8 Linh kiện cốt lõi
              </span>
              <span className="font-mono text-[9.5px] font-semibold text-emerald-600">
                Check tương thích
              </span>
            </div>
            <ul className="space-y-0.5">
              {CORE_SIDEBAR_ORDER.map((code) => (
                <SidebarCategoryItem key={code} code={code} />
              ))}
            </ul>

            <div className="my-1.5 flex items-center gap-2 px-2">
              <span className="h-px flex-1 bg-slate-100" />
              <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400">
                3 Thiết bị ngoại vi
              </span>
              <span className="h-px flex-1 bg-slate-100" />
            </div>
            <ul className="space-y-0.5">
              {PERIPHERAL_SIDEBAR_ORDER.map((code) => (
                <SidebarCategoryItem key={code} code={code} />
              ))}
            </ul>
          </div>

          {/* Highlighted Build PC & Verify PDF CTA Block (fills bottom cleanly) */}
          <div className="relative overflow-hidden border-t border-slate-800 bg-gradient-to-br from-[#0F172A] via-slate-900 to-rose-950 p-3 text-white">
            <div className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-[#E11D48]/30 blur-2xl" />
            <div className="relative">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-[#E11D48]/20 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-rose-200">
                  <Sparkles className="h-2.5 w-2.5" />
                  Build PC tự động
                </span>
                <span className="font-mono text-[9.5px] font-semibold text-emerald-300">
                  4 luật real-time
                </span>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {QUICK_PRESETS.map((preset) => (
                  <Link
                    key={preset.label}
                    href="/build-pc"
                    className={`rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-center text-[10px] font-semibold text-slate-200 transition-all hover:bg-white/10 ${preset.tone}`}
                  >
                    {preset.label}
                  </Link>
                ))}
              </div>

              <Link
                href="/build-pc"
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#E11D48] px-3 py-2 text-xs font-extrabold text-white shadow-md shadow-rose-600/30 transition-all hover:bg-[#BE123C] active:scale-[0.98]"
              >
                <Wrench className="h-3.5 w-3.5" />
                Lắp cấu hình ngay
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>

              <Link
                href="/verify-document"
                className="mt-2 flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[10.5px] font-bold text-emerald-300 transition-colors hover:bg-emerald-500/20"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Xác thực Báo giá PDF (QR)
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Hero Banner */}
        <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-slate-900 lg:col-span-6">
          <div className="relative h-full min-h-[320px] sm:min-h-[390px]">
            <ProductImage
              src="/images/banners/banner-hero.jpg"
              alt="Dàn PC Gaming RGB cấu hình cao TechForge PC"
              priority
              className="h-full w-full object-cover opacity-60"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-900/55 to-slate-900/20" />
            <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#E11D48] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                <Wrench className="h-3 w-3" />
                Kiểm tra tương thích thời gian thực
              </span>
              <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                Linh kiện PC chính hãng &amp;{" "}
                <span className="text-rose-400">Build PC Tự động</span>
              </h1>
              <p className="mt-2 max-w-lg text-xs leading-relaxed text-slate-200 sm:text-sm">
                Tự lắp ráp 8 linh kiện cốt lõi chuẩn Socket, RAM, Form Factor &amp; công suất nguồn PSU,
                xuất báo giá PDF có QR chữ ký số ngay lập tức.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/build-pc"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#E11D48] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#BE123C] active:scale-95 sm:text-sm"
                >
                  <Wrench className="h-4 w-4" />
                  Bắt đầu Build PC
                </Link>
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-5 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition-all hover:bg-white/25 sm:text-sm"
                >
                  Khám phá linh kiện
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Right Promo Bento Stack */}
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-3 lg:grid-cols-1">
          <Link
            href="/build-pc"
            className="group relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-slate-900"
          >
            <div className="relative h-44 lg:h-full lg:min-h-[188px]">
              <ProductImage
                src="/images/banners/banner-build-pc.jpg"
                alt="1-Click Preset Build PC Gaming và Workstation"
                className="h-full w-full object-cover opacity-55 transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/40 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-end p-4">
                <span className="font-mono text-[10px] font-bold uppercase text-emerald-400">
                  1-Click Preset Builds
                </span>
                <p className="mt-1 text-sm font-extrabold text-white">
                  Văn phòng · Gaming 1080p · Đồ họa 2K · Hi-End 4K
                </p>
              </div>
            </div>
          </Link>

          <Link
            href="/products?sort=discount"
            className="group relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-slate-900"
          >
            <div className="relative h-44 lg:h-full lg:min-h-[188px]">
              <ProductImage
                src="/images/banners/banner-flash-sale.jpg"
                alt="Card đồ họa và linh kiện giảm giá sâu"
                className="h-full w-full object-cover opacity-55 transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-rose-950/95 via-slate-900/40 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-end p-4">
                <span className="font-mono text-[10px] font-bold uppercase text-amber-300">
                  Ưu đãi RTX &amp; SSD NVMe
                </span>
                <p className="mt-1 text-sm font-extrabold text-white">
                  Giảm sốc theo khung giờ Flash Sale &amp; Voucher
                </p>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* Value Props Strip */}
      <section aria-label="Cam kết dịch vụ" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            icon: Wrench,
            color: "text-[#E11D48] bg-rose-50",
            title: "Build PC chuẩn kỹ thuật",
            desc: "Check 4 luật Socket, RAM, Case & PSU",
          },
          {
            icon: FileCheck2,
            color: "text-[#10B981] bg-emerald-50",
            title: "Báo giá PDF ký số QR",
            desc: "SHA-256 + HMAC-SHA256 chống sửa đổi",
          },
          {
            icon: CreditCard,
            color: "text-blue-600 bg-blue-50",
            title: "Thanh toán đa kênh",
            desc: "VNPay Sandbox, VietQR động & Trả góp",
          },
          {
            icon: MapPin,
            color: "text-[#F59E0B] bg-amber-50",
            title: "Tính ship theo km",
            desc: "Định vị Leaflet Map từ kho TP.HCM",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.color}`}>
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#0F172A]">{item.title}</p>
                <p className="mt-0.5 text-[11px] text-[#475569]">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Dynamic DB Sections */}
      <Suspense
        fallback={
          <div className="space-y-8">
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-6 xl:grid-cols-11">
              {Array.from({ length: 11 }).map((_, idx) => (
                <div key={idx} className="h-28 animate-pulse rounded-xl bg-white" />
              ))}
            </div>
            <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-80 animate-pulse rounded-xl bg-white" />
              ))}
            </div>
          </div>
        }
      >
        <HomeDynamicSections />
      </Suspense>
    </div>
  );
}
