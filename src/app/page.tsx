import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Sparkles,
  Wrench,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ProductCard } from "@/components/store/product-card";
import { RemarketingBanner } from "@/components/store/remarketing-banner";
import { formatVnd } from "@/lib/format";
import prisma from "@/lib/prisma";

async function HomeCatalogContent() {
  await connection();

  const [categories, featuredProducts, sampleBuilds] = await Promise.all([
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { products: true } } },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      include: { category: true },
      orderBy: [{ reviewCount: "desc" }, { ratingAvg: "desc" }],
      take: 8,
    }),
    prisma.pcBuild.findMany({
      where: { isCompatible: true },
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          include: { product: { include: { category: true } } },
        },
      },
      take: 3,
    }),
  ]);

  return (
    <>
      {/* 8 Hardware Categories */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-50 sm:text-2xl">
              8 Danh mục Linh kiện Chuẩn hóa
            </h2>
            <p className="text-sm text-slate-400">
              Đầy đủ thông số socket, RAM, TDP &amp; kích thước cho Build PC tự động
            </p>
          </div>
          <Link
            href="/products"
            className="text-sm font-medium text-cyan-400 hover:text-cyan-300"
          >
            Xem tất cả →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.code}`}
              className="group flex flex-col items-center gap-2 rounded-xl border border-slate-800/80 bg-slate-900/60 p-3 text-center transition hover:border-cyan-500/45 hover:bg-slate-900"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/images/products/${cat.code.toLowerCase()}.jpg`}
                alt={cat.name}
                className="h-14 w-20 rounded-lg object-cover transition group-hover:scale-105"
              />
              <div>
                <p className="font-mono text-xs font-bold text-cyan-300">
                  {cat.code}
                </p>
                <p className="text-[11px] text-slate-400">
                  {cat._count.products} sản phẩm
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-50 sm:text-2xl">
              Linh kiện Nổi bật
            </h2>
            <p className="text-sm text-slate-400">
              Sản phẩm được đánh giá cao và mua kèm nhiều nhất tại TechForge PC
            </p>
          </div>
          <Link href="/products">
            <Button
              variant="outline"
              size="sm"
              className="border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-500/50"
            >
              Khám phá 64+ SP
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={{
                id: p.id,
                sku: p.sku,
                name: p.name,
                slug: p.slug,
                brand: p.brand,
                imageUrl: p.imageUrl,
                salePrice: Number(p.salePrice),
                stockQty: p.stockQty,
                ratingAvg: p.ratingAvg,
                reviewCount: p.reviewCount,
                categoryCode: p.category.code,
              }}
            />
          ))}
        </div>
      </section>

      {/* Recommended PC Combos */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-50 sm:text-2xl">
              Combo PC Gợi ý Tương thích 100%
            </h2>
            <p className="text-sm text-slate-400">
              Mở ngay cấu hình trong Build PC Studio để tùy biến hoặc xuất báo giá PDF ký số
            </p>
          </div>
          <Link href="/build-pc">
            <Button size="sm" className="bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400">
              Tự Build PC
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {sampleBuilds.map((build) => {
            const cpu = build.items.find((i) => i.slotRole === "CPU");
            const vga = build.items.find((i) => i.slotRole === "VGA");
            const ram = build.items.find((i) => i.slotRole === "RAM");
            return (
              <Card
                key={build.id}
                className="flex flex-col justify-between border-slate-800/80 bg-slate-900/70 transition hover:border-emerald-500/40"
              >
                <CardContent className="space-y-4 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge className="border border-cyan-500/30 bg-cyan-500/10 font-mono text-xs text-cyan-300">
                      {build.targetSegment}
                    </Badge>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-emerald-400">
                      <Zap className="h-3.5 w-3.5" />
                      {build.totalWattage}W
                    </span>
                  </div>

                  <div>
                    <h3 className="line-clamp-1 text-base font-bold text-slate-50">
                      {build.buildName}
                    </h3>
                    <p className="mt-1 font-mono text-xs text-slate-400">
                      Mã chia sẻ: {build.shareCode}
                    </p>
                  </div>

                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {cpu && (
                      <li className="line-clamp-1">
                        <span className="font-mono text-cyan-400">CPU:</span>{" "}
                        {cpu.product.name}
                      </li>
                    )}
                    {vga && (
                      <li className="line-clamp-1">
                        <span className="font-mono text-purple-400">VGA:</span>{" "}
                        {vga.product.name}
                      </li>
                    )}
                    {ram && (
                      <li className="line-clamp-1">
                        <span className="font-mono text-emerald-400">RAM:</span>{" "}
                        {ram.product.name}
                      </li>
                    )}
                  </ul>

                  <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                    <span className="font-mono text-lg font-bold text-emerald-400">
                      {formatVnd(Number(build.totalPrice))}
                    </span>
                    <Link href={`/build-pc/${build.shareCode}`}>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1 border-cyan-500/40 bg-slate-950 text-cyan-300 hover:bg-cyan-500 hover:text-slate-950"
                      >
                        Xem cấu hình
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </>
  );
}

export default function HomePage() {
  return (
    <div className="tech-grid-bg">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[720px] -translate-x-1/2 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <Badge className="gap-1.5 border border-cyan-500/40 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Nhóm08_Website-TMDT-Linh-Kien-PC-TechForge • Đề tài A-3
            </Badge>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-50 sm:text-5xl lg:leading-[1.12]">
              Lắp ráp dàn PC mơ ước với{" "}
              <span className="bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent">
                Kiểm tra Tương thích Thời gian thực
              </span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Đối chiếu chuẩn Socket, RAM DDR4/DDR5, khe cắm, công suất PSU và kích thước
              Case tức thì. Hỗ trợ tư vấn AI theo ngôn ngữ tự nhiên và xuất báo giá PDF ký số RSA/SHA-256.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link href="/build-pc">
                <Button
                  size="lg"
                  className="gap-2 bg-cyan-500 font-bold text-slate-950 shadow-[0_0_24px_rgba(6,182,212,0.35)] hover:bg-cyan-400"
                >
                  <Wrench className="h-4 w-4" />
                  Mở Build PC Studio
                </Button>
              </Link>
              <Link href="/products">
                <Button
                  size="lg"
                  variant="outline"
                  className="gap-2 border-slate-700 bg-slate-900/90 text-slate-100 hover:border-cyan-500/50"
                >
                  <Cpu className="h-4 w-4 text-cyan-400" />
                  Duyệt 64+ Linh kiện
                </Button>
              </Link>
              <Link href="/verify-quote">
                <Button
                  size="lg"
                  variant="ghost"
                  className="gap-2 text-emerald-300 hover:bg-emerald-500/10"
                >
                  <FileCheck2 className="h-4 w-4" />
                  Xác thực báo giá PDF
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Kiểm tra Socket &amp; RAM 100% chính xác
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Tính toán công suất PSU 1.25× an toàn
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Chữ ký số RSA-2048 &amp; QR Code
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card className="border-cyan-500/30 bg-slate-900/80 shadow-[0_0_40px_rgba(6,182,212,0.12)]">
              <CardContent className="space-y-4 p-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-wider text-cyan-400">
                    Compatibility Engine v1.0
                  </span>
                  <Badge className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    READY
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "CPU + Mainboard", value: "Socket Match" },
                    { label: "RAM Bus & Slots", value: "DDR4 / DDR5" },
                    { label: "PSU Headroom", value: "≥ 1.25× TDP" },
                    { label: "VGA Clearance", value: "mm <= Case Max" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-slate-800 bg-slate-950/80 p-3"
                    >
                      <p className="text-[11px] text-slate-400">{item.label}</p>
                      <p className="mt-1 font-mono text-xs font-bold text-slate-100">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 font-mono text-xs text-slate-300">
                  <p className="text-cyan-400">$ ai-advisor &quot;Tầm 22 triệu chơi Valorant, nguồn dư tải&quot;</p>
                  <p className="mt-1.5 text-emerald-400">
                    ✓ Đề xuất i5-13400F + B760M + RTX 4060 + PSU 650W (Tương thích 100%)
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6">
        <RemarketingBanner />

        <Suspense
          fallback={
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-72 animate-pulse rounded-xl border border-slate-800 bg-slate-900/50"
                />
              ))}
            </div>
          }
        >
          <HomeCatalogContent />
        </Suspense>
      </div>
    </div>
  );
}
