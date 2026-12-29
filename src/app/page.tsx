import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, Database, ShieldCheck, Wrench } from "lucide-react";
import { ProductImage } from "@/components/shared/product-image";
import { formatVnd } from "@/lib/security";
import prisma from "@/lib/prisma";

const CATEGORY_PREVIEW = [
  { code: "CPU", label: "CPU", img: "/images/products/cpu-intel.jpg" },
  { code: "MAINBOARD", label: "Mainboard", img: "/images/products/main-asus.jpg" },
  { code: "RAM", label: "RAM", img: "/images/products/ram-rgb.jpg" },
  { code: "VGA", label: "VGA", img: "/images/products/vga-rtx-pro.jpg" },
  { code: "SSD", label: "SSD NVMe", img: "/images/products/ssd-samsung.jpg" },
  { code: "PSU", label: "Nguồn PSU", img: "/images/products/psu-modular.jpg" },
  { code: "CASE", label: "Case PC", img: "/images/products/case-fishtank.jpg" },
  { code: "COOLER", label: "Tản nhiệt", img: "/images/products/cooler-air.jpg" },
  { code: "MONITOR", label: "Màn hình", img: "/images/products/monitor.jpg" },
  { code: "KEYBOARD", label: "Bàn phím", img: "/images/products/keyboard.jpg" },
  { code: "MOUSE", label: "Chuột", img: "/images/products/mouse-wireless.jpg" },
];

async function DbStatsCard() {
  await connection();
  let counts = { products: 0, orders: 0, events: 0, categories: 0 };
  try {
    const [products, orders, events, categories] = await Promise.all([
      prisma.product.count(),
      prisma.order.count(),
      prisma.eventLog.count(),
      prisma.category.count(),
    ]);
    counts = { products, orders, events, categories };
  } catch {
    // Graceful fallback if DB is temporarily unreachable
  }

  return (
    <div className="mt-4 grid grid-cols-2 gap-3">
      {[
        { label: "Danh mục", val: counts.categories },
        { label: "Sản phẩm", val: counts.products },
        { label: "Đơn hàng", val: counts.orders },
        { label: "Event Logs", val: counts.events },
      ].map((s) => (
        <div key={s.label} className="rounded-lg border border-slate-100 bg-[#F8FAFC] p-3">
          <p className="text-[11px] text-[#475569]">{s.label}</p>
          <p className="mt-0.5 font-mono text-xl font-extrabold tabular-nums text-[#0F172A]">
            {s.val}
          </p>
        </div>
      ))}
    </div>
  );
}

async function FeaturedProductsSection() {
  await connection();
  let sampleProducts: Array<{
    id: string;
    name: string;
    slug: string;
    brand: string;
    price: number;
    originalPrice: number;
    imageUrl: string;
    categoryCode: string;
  }> = [];

  try {
    const featured = await prisma.product.findMany({
      where: { isActive: true },
      include: { category: { select: { code: true } } },
      orderBy: { ratingAvg: "desc" },
      take: 4,
    });
    sampleProducts = featured.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      brand: p.brand,
      price: Number(p.price),
      originalPrice: Number(p.originalPrice),
      imageUrl: p.imageUrl,
      categoryCode: p.category.code,
    }));
  } catch {
    return null;
  }

  if (sampleProducts.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold tracking-tight text-[#0F172A]">
          Một số linh kiện thật từ MySQL (mẫu hiển thị Bước 1)
        </h2>
        <Link href="/products" className="text-xs font-bold text-[#E11D48] hover:underline">
          Xem tất cả →
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {sampleProducts.map((p) => {
          const discountPct =
            p.originalPrice > p.price
              ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
              : 0;
          return (
            <Link
              key={p.id}
              href={`/products/${p.slug}`}
              className="group rounded-xl border border-[#E2E8F0] bg-white p-3 transition-all hover:border-rose-500/60 hover:shadow-lg hover:shadow-rose-500/10"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[#F8FAFC]">
                <ProductImage
                  src={p.imageUrl}
                  alt={p.name}
                  categoryCode={p.categoryCode}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {discountPct > 0 && (
                  <span className="absolute top-2 left-2 rounded-md bg-[#E11D48] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    -{discountPct}%
                  </span>
                )}
              </div>
              <p className="mt-3 font-mono text-[10px] font-semibold text-[#475569]">
                {p.brand} · {p.categoryCode}
              </p>
              <h3 className="mt-1 line-clamp-2 text-sm font-bold text-[#0F172A]">{p.name}</h3>
              <p className="mt-2 font-mono text-base font-extrabold tabular-nums text-[#E11D48]">
                {formatVnd(p.price)}
              </p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      {/* Hero Bento Grid (Giai đoạn 1 preview — đầy đủ Mega Menu & Flash Sale ở Bước 2) */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-slate-900 lg:col-span-8">
          <div className="relative aspect-[16/8] w-full">
            <ProductImage
              src="/images/banners/banner-hero.jpg"
              alt="Góc máy Gaming PC TechForge"
              priority
              className="h-full w-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/60 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-10">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#E11D48] px-3 py-1 font-mono text-[11px] font-bold text-white">
                GIAI ĐOẠN 1 HOÀN TẤT · MYSQL 8.0 + RBAC
              </span>
              <h1 className="mt-4 max-w-xl text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                Linh kiện PC chính hãng &amp; <span className="text-rose-400">Build PC Tự động</span>
              </h1>
              <p className="mt-2 max-w-lg text-sm text-slate-300">
                Đã dựng xong 17 nhóm thực thể (19 bảng MySQL Workbench), tải bộ ảnh cục bộ,
                seed dữ liệu chuẩn và bảo mật Auth JWT HttpOnly + RBAC 3 role.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#E11D48] px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-[#BE123C] active:scale-95"
                >
                  Đăng nhập Demo 3 Role
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/build-pc"
                  className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/25"
                >
                  <Wrench className="h-4 w-4 text-rose-300" />
                  Build PC (Bước 3)
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 lg:col-span-4">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F172A]">
              <Database className="h-4 w-4 text-[#E11D48]" />
              Trạng thái CSDL MySQL
            </div>
            <Suspense
              fallback={
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-16 animate-pulse rounded-lg bg-slate-100" />
                  ))}
                </div>
              }
            >
              <DbStatsCard />
            </Suspense>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-slate-900 p-5 text-white">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              Kiểm tra RBAC nhanh
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Thử truy cập <code className="font-mono text-rose-300">/admin/dashboard</code> (ADMIN),{" "}
              <code className="font-mono text-amber-300">/admin/operations</code> (STAFF/ADMIN) hoặc{" "}
              <code className="font-mono text-emerald-300">/account</code> (CUSTOMER).
            </p>
          </div>
        </div>
      </section>

      {/* 11 Categories Strip */}
      <section className="space-y-4">
        <h2 className="text-lg font-extrabold tracking-tight text-[#0F172A]">
          11 Danh mục linh kiện &amp; thiết bị ngoại vi
        </h2>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-11">
          {CATEGORY_PREVIEW.map((cat) => (
            <Link
              key={cat.code}
              href={`/products?category=${cat.code}`}
              className="group overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-2 text-center transition-all hover:border-rose-500/60 hover:shadow-lg hover:shadow-rose-500/10"
            >
              <div className="aspect-square overflow-hidden rounded-lg bg-[#F8FAFC]">
                <ProductImage
                  src={cat.img}
                  alt={cat.label}
                  categoryCode={cat.code}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <p className="mt-2 truncate text-[11px] font-bold text-[#0F172A]">{cat.label}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Seeded Products Preview */}
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-white" />}>
        <FeaturedProductsSection />
      </Suspense>
    </div>
  );
}
