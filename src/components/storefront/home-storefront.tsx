"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Cpu,
  Flame,
  HardDrive,
  Keyboard,
  Layers,
  Monitor,
  Mouse,
  ShieldCheck,
  Sparkles,
  Tv,
  Wind,
  Zap,
} from "lucide-react";
import { ProductImage } from "@/components/shared/product-image";

export interface ManifestProduct {
  index: number;
  category: string;
  file: string;
  md5: string;
  bytes: number;
}

interface HomeStorefrontProps {
  products: ManifestProduct[];
}

const CATEGORIES = [
  { code: "CPU", name: "Vi xử lý (CPU)", sub: "AM5 · LGA1851 · X3D", icon: Cpu },
  { code: "MAINBOARD", name: "Bo mạch chủ", sub: "Z890 · X870E · B650", icon: Layers },
  { code: "RAM", name: "Bộ nhớ RAM", sub: "DDR5 6000–8000MHz", icon: Zap },
  { code: "VGA", name: "Card đồ họa (VGA)", sub: "RTX 50 Series · RX", icon: Tv },
  { code: "SSD", name: "Ổ cứng SSD NVMe", sub: "PCIe Gen4 / Gen5", icon: HardDrive },
  { code: "PSU", name: "Nguồn máy tính", sub: "ATX 3.1 · 80+ Gold", icon: ShieldCheck },
  { code: "CASE", name: "Vỏ máy tính (Case)", sub: "Airflow · Panorama", icon: Sparkles },
  { code: "COOLER", name: "Tản nhiệt CPU", sub: "AIO 360mm · Dual Tower", icon: Wind },
  { code: "MONITOR", name: "Màn hình Gaming", sub: "OLED 240Hz · QHD", icon: Monitor },
  { code: "KEYBOARD", name: "Bàn phím cơ", sub: "Rapid Trigger · Gasket", icon: Keyboard },
  { code: "MOUSE", name: "Chuột Gaming", sub: "8000Hz · Ultralight", icon: Mouse },
] as const;

const PRICE_BASE: Record<string, number> = {
  CPU: 8990000,
  MAINBOARD: 6490000,
  RAM: 3890000,
  VGA: 19500000,
  SSD: 2790000,
  PSU: 2690000,
  CASE: 2190000,
  COOLER: 2490000,
  MONITOR: 7990000,
  KEYBOARD: 2290000,
  MOUSE: 1690000,
};

function formatVnd(value: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(value)}₫`;
}

export function HomeStorefront({ products }: HomeStorefrontProps) {
  const [activeCat, setActiveCat] = useState<string | null>(null);

  const byCategory = useMemo(() => {
    const map = new Map<string, ManifestProduct[]>();
    for (const cat of CATEGORIES) {
      map.set(cat.code, []);
    }
    for (const item of products) {
      const bucket = map.get(item.category.toUpperCase());
      if (bucket) bucket.push(item);
    }
    return map;
  }, [products]);

  const flashSaleItems = useMemo(() => products.slice(0, 8), [products]);
  const flyoutItems = activeCat ? (byCategory.get(activeCat) ?? []).slice(0, 6) : [];

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-8 px-3 py-5 sm:px-5 lg:px-6">
      {/* Hero Category Menu + Bento Grid + Mega-Flyout */}
      <section
        className="relative grid gap-4 lg:grid-cols-[270px_minmax(0,1fr)]"
        onMouseLeave={() => setActiveCat(null)}
      >
        <aside className="rounded-2xl border border-slate-800 bg-slate-900/90 p-2 text-slate-100">
          <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            11 Danh mục linh kiện
          </div>
          <ul className="space-y-0.5">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCat === cat.code;
              return (
                <li key={cat.code} onMouseEnter={() => setActiveCat(cat.code)}>
                  <Link
                    href={`/products?category=${cat.code}`}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs transition ${
                      isActive
                        ? "bg-rose-600/20 font-semibold text-white"
                        : "text-slate-300 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-rose-400" strokeWidth={1.75} />
                      <span>{cat.name}</span>
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </aside>

        <div className="relative grid gap-4 md:grid-cols-3">
          <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 md:col-span-2 md:row-span-2">
            <img
              src="/images/banners/banner-hero.jpg"
              alt="TechForge PC — Hệ thống linh kiện & Build PC tối ưu tương thích"
              className="h-full min-h-[300px] w-full object-cover opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-600/20 px-3 py-1 text-[11px] font-semibold text-rose-200">
                <Sparkles className="h-3.5 w-3.5" />
                TechForge PC · Đề tài A-3
              </span>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                Build PC chuẩn xác, kiểm tra tương thích tức thì
              </h1>
              <p className="mt-2 max-w-xl text-sm text-slate-300">
                75 SKU linh kiện đồng bộ dữ liệu, tính công suất PSU, xuất báo giá QR và
                thanh toán trực tuyến.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/build-pc"
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-500"
                >
                  Mở Build PC Studio
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-800"
                >
                  Khám phá catalog
                </Link>
              </div>
            </div>
          </div>

          <Link
            href="/build-pc"
            className="group relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900"
          >
            <img
              src="/images/banners/banner-build-pc.jpg"
              alt="Cấu hình PC Gaming & Workstation"
              className="h-44 w-full object-cover opacity-70 transition duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4">
              <p className="text-xs font-semibold text-rose-300">AUTO-CHECK</p>
              <p className="text-sm font-bold text-white">Socket · RAM · PSU</p>
            </div>
          </Link>

          <Link
            href="/products?promo=flash"
            className="group relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900"
          >
            <img
              src="/images/banners/banner-flash-sale.jpg"
              alt="Flash Sale linh kiện chính hãng"
              className="h-44 w-full object-cover opacity-70 transition duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4">
              <p className="text-xs font-semibold text-amber-300">FLASH SALE</p>
              <p className="text-sm font-bold text-white">Ưu đãi theo cấu hình</p>
            </div>
          </Link>

          {/* Mega-Flyout */}
          {activeCat && (
            <div className="animate-flyoutIn absolute inset-x-0 top-0 z-30 rounded-2xl border border-slate-700 bg-slate-900/98 p-5 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-rose-400">
                    {activeCat}
                  </p>
                  <h2 className="text-base font-bold text-white">
                    Gợi ý nổi bật — {CATEGORIES.find((c) => c.code === activeCat)?.name}
                  </h2>
                </div>
                <Link
                  href={`/products?category=${activeCat}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300 hover:text-rose-200"
                >
                  Xem tất cả <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {flyoutItems.map((item) => {
                  const base = PRICE_BASE[item.category] ?? 3500000;
                  const price = base + (item.index % 5) * 450000;
                  return (
                    <Link
                      key={item.file}
                      href={`/products?category=${item.category}&sku=${item.index}`}
                      className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 transition hover:border-rose-500/40"
                    >
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-900 p-1">
                        <ProductImage
                          src={item.file}
                          category={item.category}
                          alt={`TechForge ${item.category} SKU-${item.index}`}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-white">
                          {item.category} Series #{String(item.index).padStart(2, "0")}
                        </p>
                        <p className="mt-0.5 font-mono text-xs tabular-nums text-rose-300">
                          {formatVnd(price)}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Flash Sale Strip */}
      <section className="rounded-2xl border border-rose-500/25 bg-slate-900/80 p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-rose-500" />
            <h2 className="text-base font-bold text-white sm:text-lg">
              Flash Sale Linh Kiện Hôm Nay
            </h2>
          </div>
          <Link
            href="/products?promo=flash"
            className="text-xs font-semibold text-rose-300 hover:text-rose-200"
          >
            Xem tất cả →
          </Link>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {flashSaleItems.map((item, idx) => {
            const base = PRICE_BASE[item.category] ?? 3500000;
            const salePrice = Math.round((base + idx * 320000) * 0.88);
            return (
              <Link
                key={item.file}
                href={`/products?category=${item.category}&sku=${item.index}`}
                className="w-52 shrink-0 rounded-xl border border-slate-800 bg-slate-950/70 p-3 transition hover:border-rose-500/50"
              >
                <div className="aspect-square overflow-hidden rounded-lg bg-slate-900 p-2">
                  <ProductImage
                    src={item.file}
                    category={item.category}
                    alt={`Flash Sale ${item.category} #${item.index}`}
                    priority={idx < 2}
                  />
                </div>
                <p className="mt-2.5 truncate text-xs font-semibold text-white">
                  {item.category} Pro #{String(item.index).padStart(2, "0")}
                </p>
                <p className="mt-1 font-mono text-sm font-bold tabular-nums text-rose-400">
                  {formatVnd(salePrice)}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 11 hàng sản phẩm trượt ngang */}
      <div className="space-y-6">
        {CATEGORIES.map((cat) => {
          const items = byCategory.get(cat.code) ?? [];
          return (
            <section
              key={cat.code}
              className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-4 sm:p-5"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-white">{cat.name}</h2>
                  <p className="text-xs text-slate-400">{cat.sub}</p>
                </div>
                <Link
                  href={`/products?category=${cat.code}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-rose-500/50 hover:text-white"
                >
                  Xem thêm <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {items.map((item) => {
                  const base = PRICE_BASE[cat.code] ?? 3500000;
                  const price = base + (item.index % 6) * 420000;
                  return (
                    <Link
                      key={item.file}
                      href={`/products?category=${cat.code}&sku=${item.index}`}
                      className="w-48 shrink-0 rounded-xl border border-slate-800 bg-slate-950/70 p-3 transition hover:border-slate-600"
                    >
                      <div className="aspect-square overflow-hidden rounded-lg bg-slate-900 p-2">
                        <ProductImage
                          src={item.file}
                          category={cat.code}
                          alt={`TechForge ${cat.name} SKU-${item.index}`}
                        />
                      </div>
                      <p className="mt-2.5 truncate text-xs font-semibold text-slate-100">
                        {cat.code} SKU-{String(item.index).padStart(2, "0")}
                      </p>
                      <p className="mt-1 font-mono text-xs font-bold tabular-nums text-slate-200">
                        {formatVnd(price)}
                      </p>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}