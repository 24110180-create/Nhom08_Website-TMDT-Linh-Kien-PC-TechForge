import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight,
  Box,
  ChevronRight,
  Cpu,
  CreditCard,
  Fan,
  FileCheck2,
  HardDrive,
  Keyboard,
  LayoutGrid,
  MapPin,
  MemoryStick,
  Monitor,
  Mouse,
  Package,
  Sparkles,
  Wrench,
  Zap,
} from "lucide-react";
import type { CategoryCode } from "@/generated/prisma/client";
import { FlashSaleSection } from "@/components/home/flash-sale-section";
import { ProductImage } from "@/components/shared/product-image";
import { ProductCard } from "@/components/store/product-card";
import {
  getActiveCampaigns,
  getActiveFlashSale,
  getCategoriesWithCounts,
  queryProducts,
} from "@/lib/catalog";
import { CATEGORY_META } from "@/lib/specs-display";

const SIDEBAR_ORDER: CategoryCode[] = [
  "CPU",
  "MAINBOARD",
  "RAM",
  "VGA",
  "SSD",
  "PSU",
  "CASE",
  "COOLER",
  "MONITOR",
  "KEYBOARD",
  "MOUSE",
];

function CatIcon({ code }: { code: CategoryCode }) {
  const cls = "h-4 w-4 text-slate-500 group-hover:text-[#E11D48] transition-colors";
  switch (code) {
    case "CPU":
      return <Cpu className={cls} />;
    case "MAINBOARD":
      return <LayoutGrid className={cls} />;
    case "RAM":
      return <MemoryStick className={cls} />;
    case "VGA":
      return <Box className={cls} />;
    case "SSD":
      return <HardDrive className={cls} />;
    case "PSU":
      return <Zap className={cls} />;
    case "CASE":
      return <Package className={cls} />;
    case "COOLER":
      return <Fan className={cls} />;
    case "MONITOR":
      return <Monitor className={cls} />;
    case "KEYBOARD":
      return <Keyboard className={cls} />;
    case "MOUSE":
      return <Mouse className={cls} />;
  }
}

async function HomeDynamicSections() {
  await connection();
  const [categories, flashSale, coreResult, monitorResult, keyboardResult, mouseResult, campaigns] =
    await Promise.all([
      getCategoriesWithCounts(),
      getActiveFlashSale(),
      queryProducts({ sort: "rating", limit: 8 }),
      queryProducts({ category: "MONITOR", sort: "rating", limit: 2 }),
      queryProducts({ category: "KEYBOARD", sort: "rating", limit: 1 }),
      queryProducts({ category: "MOUSE", sort: "rating", limit: 1 }),
      getActiveCampaigns(),
    ]);

  const peripherals = [
    ...monitorResult.items,
    ...keyboardResult.items,
    ...mouseResult.items,
  ].slice(0, 4);

  const coreFeatured = coreResult.items.filter((p) => p.category.groupType === "CORE_PC").slice(0, 8);

  return (
    <div className="space-y-10">
      {/* 11 Danh mục strip */}
      <section aria-labelledby="categories-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="categories-heading" className="text-lg font-extrabold tracking-tight text-[#0F172A]">
            Danh mục linh kiện &amp; thiết bị
          </h2>
          <Link href="/products" className="inline-flex items-center gap-1 text-xs font-bold text-[#E11D48] hover:underline">
            Xem tất cả
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-11">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.code}`}
              className="group overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-2 text-center transition-all hover:border-rose-500/60 hover:shadow-lg hover:shadow-rose-500/10"
            >
              <div className="aspect-square overflow-hidden rounded-lg bg-[#F8FAFC]">
                <ProductImage
                  src={CATEGORY_META[cat.code].fallbackImg}
                  alt={cat.name}
                  categoryCode={cat.code}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <p className="mt-2 truncate text-[11px] font-bold text-[#0F172A]">
                {CATEGORY_META[cat.code].shortLabel}
              </p>
              <p className="font-mono text-[10px] text-[#475569]">{cat.productCount} SP</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Flash Sale Countdown */}
      {flashSale && <FlashSaleSection flashSale={flashSale} />}

      {/* Linh kiện cốt lõi nổi bật */}
      <section aria-labelledby="featured-core-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="featured-core-heading" className="text-lg font-extrabold tracking-tight text-[#0F172A] sm:text-xl">
              Linh kiện PC cốt lõi bán chạy
            </h2>
            <p className="text-xs text-[#475569]">
              Hỗ trợ lọc đa tiêu chí theo Socket, chuẩn RAM, Form Factor &amp; Công suất nguồn PSU
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-bold text-[#0F172A] transition-all hover:border-rose-500/60 hover:text-[#E11D48]"
          >
            Xem kho 75+ linh kiện
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {coreFeatured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Bento Grid Preset Builds & Campaign UTM */}
      {campaigns.length > 0 && (
        <section aria-labelledby="campaigns-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="campaigns-heading" className="text-lg font-extrabold tracking-tight text-[#0F172A]">
              Chiến dịch &amp; Gói cấu hình nổi bật
            </h2>
            <span className="font-mono text-[11px] font-semibold text-[#475569]">
              Hỗ trợ theo dõi UTM Attribution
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

      {/* Thiết bị ngoại vi (MONITOR / KEYBOARD / MOUSE) */}
      {peripherals.length > 0 && (
        <section aria-labelledby="peripherals-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="peripherals-heading" className="text-lg font-extrabold tracking-tight text-[#0F172A] sm:text-xl">
                Thiết bị ngoại vi hoàn thiện góc máy
              </h2>
              <p className="text-xs text-[#475569]">
                Màn hình IPS 144Hz–240Hz, bàn phím cơ &amp; chuột gaming siêu nhẹ mua kèm Build PC
              </p>
            </div>
            <Link
              href="/products?category=MONITOR"
              className="text-xs font-bold text-[#E11D48] hover:underline"
            >
              Xem ngoại vi →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {peripherals.map((product) => (
              <ProductCard key={product.id} product={product} />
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
        {/* Left Category Rail (Desktop) */}
        <aside className="hidden rounded-2xl border border-[#E2E8F0] bg-white p-2 lg:col-span-3 lg:block">
          <ul className="space-y-0.5">
            {SIDEBAR_ORDER.map((code) => (
              <li key={code}>
                <Link
                  href={`/products?category=${code}`}
                  className="group flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-[#0F172A] transition-all hover:bg-rose-50 hover:text-[#E11D48]"
                >
                  <span className="flex items-center gap-2.5">
                    <CatIcon code={code} />
                    {CATEGORY_META[code].label}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#E11D48]" />
                </Link>
              </li>
            ))}
          </ul>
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
