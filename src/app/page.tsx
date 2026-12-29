import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight,
  CreditCard,
  FileCheck2,
  MapPin,
  Sparkles,
  Wrench,
} from "lucide-react";
import type { CategoryCode } from "@/generated/prisma/client";
import { CategoryProductRow } from "@/components/home/category-product-row";
import { HeroCategoryMenu } from "@/components/home/hero-category-menu";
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
    <div className="mx-auto w-full max-w-[1600px] space-y-6 px-3 py-4 sm:px-5 sm:py-5 lg:px-6">
      {/* Hero Bento Grid with HACOM-style Minimalist Hover Flyout Sidebar */}
      <HeroCategoryMenu>
        {/* Main Hero Banner */}
        <div className="relative h-[300px] min-h-0 overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#080B12] sm:h-[360px] lg:h-full">
          <ProductImage
            src="/images/banners/banner-hero.jpg"
            alt="Trọn bộ PC Gaming full setup gồm thùng case kính RGB, màn hình, bàn phím cơ và chuột không dây TechForge PC"
            priority
            className="absolute inset-0 h-full w-full object-cover object-[68%_center] opacity-95"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/35 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
          <div className="relative z-10 flex h-full flex-col justify-end p-5 sm:p-7 lg:p-8">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#E11D48] px-3 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-white shadow-sm">
              <Wrench className="h-3 w-3" />
              Kiểm tra tương thích thời gian thực
            </span>
            <h1 className="mt-2.5 max-w-md text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl lg:text-[34px]">
              Linh kiện PC chính hãng &amp;{" "}
              <span className="text-rose-400">Build PC Tự động</span>
            </h1>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-200 sm:text-[13.5px]">
              Tự lắp ráp 8 linh kiện cốt lõi chuẩn Socket, RAM, Form Factor &amp; công suất nguồn PSU,
              xuất báo giá PDF có QR chữ ký số ngay lập tức.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/build-pc"
                className="inline-flex items-center gap-2 rounded-lg bg-[#E11D48] px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-rose-950/40 transition-all hover:bg-[#BE123C] active:scale-95 sm:text-sm"
              >
                <Wrench className="h-4 w-4" />
                Bắt đầu Build PC
              </Link>
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition-all hover:bg-white/20 sm:text-sm"
              >
                Khám phá linh kiện
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Right Promo Bento Stack */}
        <div className="grid min-h-0 gap-3 sm:grid-cols-2 lg:h-full lg:grid-cols-1 lg:grid-rows-2">
          <Link
            href="/build-pc"
            className="group relative h-44 min-h-0 overflow-hidden rounded-xl border border-[#E2E8F0] bg-slate-900 lg:h-full"
          >
            <ProductImage
              src="/images/banners/banner-build-pc.jpg"
              alt="1-Click Preset Build PC Gaming và Workstation"
              className="absolute inset-0 h-full w-full object-cover object-center opacity-70 transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/35 to-transparent" />
            <div className="relative z-10 flex h-full flex-col justify-end p-4 sm:p-5">
              <span className="text-[10.5px] font-bold uppercase tracking-wide text-emerald-400">
                1-Click Preset Builds
              </span>
              <p className="mt-1 text-sm font-bold text-white sm:text-[15px]">
                Văn phòng · Gaming 1080p · Đồ họa 2K · Hi-End 4K
              </p>
            </div>
          </Link>

          <Link
            href="/products?sort=discount"
            className="group relative h-44 min-h-0 overflow-hidden rounded-xl border border-[#E2E8F0] bg-slate-900 lg:h-full"
          >
            <ProductImage
              src="/images/banners/banner-flash-sale.jpg"
              alt="Card đồ họa và linh kiện giảm giá sâu"
              className="absolute inset-0 h-full w-full object-cover object-center opacity-70 transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-rose-950/95 via-slate-900/35 to-transparent" />
            <div className="relative z-10 flex h-full flex-col justify-end p-4 sm:p-5">
              <span className="text-[10.5px] font-bold uppercase tracking-wide text-amber-300">
                Ưu đãi RTX &amp; SSD NVMe
              </span>
              <p className="mt-1 text-sm font-bold text-white sm:text-[15px]">
                Giảm sốc theo khung giờ Flash Sale &amp; Voucher
              </p>
            </div>
          </Link>
        </div>
      </HeroCategoryMenu>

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
