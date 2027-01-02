import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import {
  CheckCircle2,
  ChevronRight,
  Flame,
  ShieldCheck,
  Star,
  Truck,
  Wrench,
} from "lucide-react";
import { CopyableCode } from "@/components/shared/copyable-code";
import { ProductImage } from "@/components/shared/product-image";
import { AddToCartButton } from "@/components/store/add-to-cart-button";
import { BuyNowButton } from "@/components/store/buy-now-button";
import { ProductCard } from "@/components/store/product-card";
import { ProductReviews } from "@/components/store/product-reviews";
import { getProductDetailBySlug } from "@/lib/catalog";
import { extractSpecHighlights } from "@/lib/compatibility";
import { formatVnd } from "@/lib/security";
import { CATEGORY_META, calcDiscountPercent, formatSpecRows } from "@/lib/specs-display";

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  try {
    const data = await getProductDetailBySlug(slug);
    if (!data) {
      return { title: "Không tìm thấy sản phẩm" };
    }
    const { product } = data;
    const price = product.flashSale ? product.flashSale.salePrice : product.price;
    const description = `${product.name} chính hãng ${product.brand} giá ${formatVnd(price)}. ${product.description.slice(0, 140)}`;
    const imageUrl = product.imageUrl.startsWith("http")
      ? product.imageUrl
      : `${SITE_URL}${product.imageUrl}`;

    return {
      title: `${product.name} | Chính hãng ${product.brand}`,
      description,
      alternates: {
        canonical: `${SITE_URL}/products/${product.slug}`,
      },
      openGraph: {
        title: `${product.name} — TechForge PC`,
        description,
        url: `${SITE_URL}/products/${product.slug}`,
        images: [{ url: imageUrl, alt: product.name }],
        type: "website",
        locale: "vi_VN",
      },
    };
  } catch {
    return { title: "Chi tiết linh kiện PC" };
  }
}

function serializeJsonLd(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}

async function ProductDetailContent({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const data = await getProductDetailBySlug(slug);
  if (!data) notFound();

  const { product, reviews, related } = data;
  const effectivePrice = product.flashSale ? product.flashSale.salePrice : product.price;
  const discountPct = calcDiscountPercent(effectivePrice, product.originalPrice);
  const specRows = formatSpecRows(product.specs);
  const highlights = extractSpecHighlights(product.category.code, product.specs);
  const meta = CATEGORY_META[product.category.code];
  const absoluteImg = product.imageUrl.startsWith("http")
    ? product.imageUrl
    : `${SITE_URL}${product.imageUrl}`;

  // Schema Markup JSON-LD: Product + AggregateRating + Review
  const productJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.description,
    image: [absoluteImg],
    brand: {
      "@type": "Brand",
      name: product.brand,
    },
    category: meta.label,
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/products/${product.slug}`,
      priceCurrency: "VND",
      price: Math.round(effectivePrice),
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: "TechForge PC",
      },
    },
  };

  if (product.reviewCount > 0) {
    productJsonLd.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: Number(product.ratingAvg.toFixed(2)),
      reviewCount: product.reviewCount,
      bestRating: 5,
      worstRating: 1,
    };
    productJsonLd.review = reviews.slice(0, 5).map((r) => ({
      "@type": "Review",
      author: {
        "@type": "Person",
        name: r.authorName,
      },
      datePublished: r.createdAt.slice(0, 10),
      reviewBody: r.comment,
      reviewRating: {
        "@type": "Rating",
        ratingValue: r.rating,
        bestRating: 5,
        worstRating: 1,
      },
    }));
  }

  // Schema Markup JSON-LD: BreadcrumbList
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Trang chủ",
        item: `${SITE_URL}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Linh kiện PC",
        item: `${SITE_URL}/products`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: meta.label,
        item: `${SITE_URL}/products?category=${product.category.code}`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: product.name,
        item: `${SITE_URL}/products/${product.slug}`,
      },
    ],
  };

  return (
    <div className="space-y-8">
      {/* Schema Markup JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#475569]">
        <Link href="/" className="hover:text-[#E11D48]">
          Trang chủ
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/products" className="hover:text-[#E11D48]">
          Linh kiện PC
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href={`/products?category=${product.category.code}`}
          className="hover:text-[#E11D48]"
        >
          {meta.shortLabel}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate font-bold text-[#0F172A]">{product.name}</span>
      </nav>

      {/* Main Product Panel */}
      <article className="grid gap-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs lg:grid-cols-12 lg:p-7">
        {/* Left Gallery */}
        <div className="lg:col-span-5">
          <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-[#F8FAFC]">
            <div className="aspect-[4/3]">
              <ProductImage
                src={product.imageUrl}
                alt={`${product.name} - hình ảnh sản phẩm chính hãng`}
                categoryCode={product.category.code}
                priority
                className="h-full w-full object-cover"
              />
            </div>
            {discountPct > 0 && (
              <span className="absolute top-3 left-3 rounded-lg bg-[#E11D48] px-2.5 py-1 font-mono text-xs font-extrabold text-white shadow-sm">
                -{discountPct}%
              </span>
            )}
          </div>
        </div>

        {/* Right Info */}
        <div className="flex flex-col lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
              {product.brand}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#475569]">
              SKU: {product.sku}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                product.stock > 0
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : "bg-slate-200 text-slate-700"
              }`}
            >
              {product.stock > 0 ? `Còn ${product.stock} sản phẩm` : "Tạm hết hàng"}
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-[#0F172A] sm:text-3xl">
            {product.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <CopyableCode code={product.sku} variant="sku" size="sm" prefix="Mã SP (SKU):" />
          </div>

          {/* Rating anchor */}
          <div className="mt-2.5 flex items-center gap-2 text-xs">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`h-4 w-4 ${
                    s <= Math.round(product.ratingAvg)
                      ? "fill-amber-400 text-amber-400"
                      : "text-slate-200"
                  }`}
                />
              ))}
            </div>
            <a href="#reviews" className="font-mono font-bold text-[#0F172A] hover:text-[#E11D48]">
              {product.ratingAvg.toFixed(1)}
            </a>
            <a href="#reviews" className="text-[#475569] hover:underline">
              ({product.reviewCount} đánh giá Verified Purchase)
            </a>
          </div>

          {/* Price Block */}
          <div className="mt-5 rounded-xl border border-rose-100 bg-rose-50/60 p-4">
            {product.flashSale && (
              <div className="mb-2 inline-flex items-center gap-1 rounded-md bg-amber-500 px-2 py-0.5 font-mono text-[10px] font-extrabold text-slate-950">
                <Flame className="h-3 w-3" />
                Đang Flash Sale · Còn {Math.max(0, product.flashSale.stockLimit - product.flashSale.soldCount)} suất
              </div>
            )}
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-mono text-3xl font-extrabold tabular-nums text-[#E11D48]">
                {formatVnd(effectivePrice)}
              </span>
              {product.originalPrice > effectivePrice && (
                <>
                  <span className="font-mono text-sm tabular-nums text-slate-400 line-through">
                    {formatVnd(product.originalPrice)}
                  </span>
                  <span className="rounded bg-[#E11D48]/10 px-2 py-0.5 font-mono text-xs font-bold text-[#E11D48]">
                    Tiết kiệm {formatVnd(product.originalPrice - effectivePrice)}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Summary highlights */}
          {highlights.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {highlights.map((h) => (
                <span
                  key={h}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 font-mono text-xs font-semibold text-[#0F172A]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                  {h}
                </span>
              ))}
            </div>
          )}

          <p className="mt-4 text-sm leading-relaxed text-[#475569]">{product.description}</p>

          {/* CTAs — GearVN style: MUA NGAY rõ ràng + Thêm giỏ hàng + Build PC */}
          <div className="mt-6 flex flex-wrap items-stretch gap-2.5">
            <BuyNowButton
              productId={product.id}
              productName={product.name}
              disabled={product.stock <= 0}
            />
            <AddToCartButton
              productId={product.id}
              productName={product.name}
              disabled={product.stock <= 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-slate-900 bg-white px-4 py-3 text-xs font-bold text-slate-900 transition-all hover:bg-slate-900 hover:text-white disabled:opacity-45 active:scale-95"
            />
            <Link
              href={`/build-pc?add=${product.slug}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-[#E11D48] transition-all hover:bg-rose-100 active:scale-95"
            >
              <Wrench className="h-4 w-4" />
              Build PC
            </Link>
          </div>

          {/* Guarantees */}
          <div className="mt-6 grid gap-2.5 border-t border-slate-100 pt-4 text-xs text-[#475569] sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981]" />
              Xuất hóa đơn PDF kèm mã QR chữ ký số
            </div>
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 shrink-0 text-blue-600" />
              Tính phí vận chuyển theo km qua Leaflet Map
            </div>
          </div>
        </div>
      </article>

      {/* Specs Table */}
      <section aria-labelledby="specs-heading" className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
        <h2 id="specs-heading" className="text-lg font-extrabold text-[#0F172A]">
          Thông số kỹ thuật chi tiết
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-sm">
            <tbody className="divide-y divide-slate-100">
              <tr className="bg-[#F8FAFC]">
                <th className="w-1/3 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-[#475569]">
                  Danh mục
                </th>
                <td className="px-4 py-3 font-semibold text-[#0F172A]">{meta.label}</td>
              </tr>
              <tr>
                <th className="w-1/3 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-[#475569]">
                  Thương hiệu
                </th>
                <td className="px-4 py-3 font-semibold text-[#0F172A]">{product.brand}</td>
              </tr>
              <tr className="bg-[#F8FAFC]">
                <th className="w-1/3 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-[#475569]">
                  Mã sản phẩm (SKU)
                </th>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0F172A]">
                  {product.sku}
                </td>
              </tr>
              {specRows.map((row, idx) => (
                <tr key={row.key} className={idx % 2 === 1 ? "bg-[#F8FAFC]" : "bg-white"}>
                  <th className="w-1/3 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-[#475569]">
                    {row.label}
                  </th>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0F172A]">
                    {row.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Verified Purchase Reviews */}
      <ProductReviews
        slug={product.slug}
        initialRatingAvg={product.ratingAvg}
        initialReviewCount={product.reviewCount}
        initialReviews={reviews}
      />

      {/* Related Products */}
      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="related-heading" className="text-lg font-extrabold text-[#0F172A]">
              Sản phẩm cùng danh mục {meta.shortLabel}
            </h2>
            <Link
              href={`/products?category=${product.category.code}`}
              className="text-xs font-bold text-[#E11D48] hover:underline"
            >
              Xem thêm →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="mx-auto w-full max-w-[1600px] px-3 py-6 sm:px-5 lg:px-6">
      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="h-5 w-64 animate-pulse rounded bg-slate-200" />
            <div className="h-[420px] animate-pulse rounded-2xl bg-white" />
            <div className="h-64 animate-pulse rounded-2xl bg-white" />
          </div>
        }
      >
        <ProductDetailContent params={params} />
      </Suspense>
    </div>
  );
}
