import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldCheck, Star, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { ProductCard } from "@/components/store/product-card";
import { ProductDetailActions } from "@/components/store/product-detail-actions";
import { formatVnd } from "@/lib/format";
import prisma from "@/lib/prisma";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: { category: true },
  });

  if (!product) {
    return { title: "Không tìm thấy sản phẩm" };
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const description =
    product.description ||
    `Mua ${product.name} (${product.brand}) chính hãng giá ${formatVnd(Number(product.salePrice))} tại TechForge PC.`;

  return {
    title: product.name,
    description,
    openGraph: {
      title: `${product.name} | TechForge PC`,
      description,
      url: `${baseUrl}/products/${product.slug}`,
      type: "website",
      images: product.imageUrl ? [{ url: `${baseUrl}${product.imageUrl}` }] : [],
    },
  };
}

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: { category: true, spec: true },
  });

  if (!product || !product.isActive) {
    notFound();
  }

  const relatedOrderIds = await prisma.orderItem.findMany({
    where: { productId: product.id },
    select: { orderId: true },
    take: 40,
  });

  const orderIds = relatedOrderIds.map((r) => r.orderId);
  const coGrouped =
    orderIds.length > 0
      ? await prisma.orderItem.groupBy({
          by: ["productId"],
          where: {
            orderId: { in: orderIds },
            productId: { not: product.id },
          },
          _count: { productId: true },
          orderBy: { _count: { productId: "desc" } },
          take: 4,
        })
      : [];

  const coProducts =
    coGrouped.length > 0
      ? await prisma.product.findMany({
          where: { id: { in: coGrouped.map((c) => c.productId) }, isActive: true },
          include: { category: true },
        })
      : [];

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const salePrice = Number(product.salePrice);

  const specRows: Array<{ label: string; value: string }> = [
    { label: "Mã SKU", value: product.sku },
    { label: "Thương hiệu", value: product.brand },
    { label: "Danh mục", value: product.category.name },
  ];

  if (product.spec?.socket) specRows.push({ label: "Socket", value: product.spec.socket });
  if (product.spec?.ramType) specRows.push({ label: "Chuẩn RAM", value: product.spec.ramType });
  if (product.spec?.ramSlots) specRows.push({ label: "Số khe RAM", value: `${product.spec.ramSlots} khe` });
  if (product.spec?.maxRamGb) specRows.push({ label: "Hỗ trợ RAM tối đa", value: `${product.spec.maxRamGb} GB` });
  if (product.spec?.ramCapacityGb) specRows.push({ label: "Dung lượng RAM", value: `${product.spec.ramCapacityGb} GB` });
  if (product.spec?.tdpWatt) specRows.push({ label: "Công suất TDP", value: `${product.spec.tdpWatt} W` });
  if (product.spec?.psuWattage) specRows.push({ label: "Công suất nguồn", value: `${product.spec.psuWattage} W` });
  if (product.spec?.formFactor) specRows.push({ label: "Form Factor", value: product.spec.formFactor });
  if (product.spec?.vgaLengthMm) specRows.push({ label: "Chiều dài VGA", value: `${product.spec.vgaLengthMm} mm` });
  if (product.spec?.caseMaxVgaMm) specRows.push({ label: "Hỗ trợ VGA tối đa", value: `${product.spec.caseMaxVgaMm} mm` });

  if (product.spec?.specJson && typeof product.spec.specJson === "object") {
    for (const [k, v] of Object.entries(product.spec.specJson as Record<string, unknown>)) {
      specRows.push({ label: k, value: String(v) });
    }
  }

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.description || product.name,
    image: product.imageUrl ? `${baseUrl}${product.imageUrl}` : undefined,
    brand: { "@type": "Brand", name: product.brand },
    offers: {
      "@type": "Offer",
      url: `${baseUrl}/products/${product.slug}`,
      priceCurrency: "VND",
      price: salePrice,
      availability:
        product.stockQty > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.ratingAvg,
      reviewCount: Math.max(1, product.reviewCount),
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Trang chủ", item: baseUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: "Sản phẩm",
        item: `${baseUrl}/products`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: product.name,
        item: `${baseUrl}/products/${product.slug}`,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
        <Link href="/" className="hover:text-cyan-300">
          Trang chủ
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/products" className="hover:text-cyan-300">
          Linh kiện PC
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href={`/products?category=${product.category.code}`}
          className="hover:text-cyan-300"
        >
          {product.category.code}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-slate-200">{product.name}</span>
      </nav>

      {/* Product Overview */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                product.imageUrl ||
                `/images/products/${product.category.code.toLowerCase()}.jpg`
              }
              alt={product.name}
              className="aspect-[4/3] w-full rounded-xl object-cover"
            />
          </div>
        </div>

        <div className="space-y-6 lg:col-span-7">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="border border-cyan-500/30 bg-cyan-500/10 font-mono text-cyan-300">
                {product.category.code}
              </Badge>
              <Badge variant="outline" className="border-slate-700 text-slate-300">
                {product.brand}
              </Badge>
              <span className="font-mono text-xs text-slate-400">
                SKU: {product.sku}
              </span>
            </div>

            <h1 className="text-2xl font-bold text-slate-50 sm:text-3xl">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-sm">
              <span className="inline-flex items-center gap-1.5 text-amber-400">
                <Star className="h-4 w-4 fill-amber-400" />
                <strong>{product.ratingAvg.toFixed(1)}</strong>
                <span className="text-slate-400">
                  ({product.reviewCount} đánh giá)
                </span>
              </span>
              <span className="font-mono text-xs text-emerald-400">
                {product.stockQty > 0
                  ? `Còn hàng (${product.stockQty} sản phẩm)`
                  : "Tạm hết hàng"}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Giá bán tại TechForge PC
            </p>
            <p className="mt-1 font-mono text-3xl font-extrabold text-cyan-400">
              {formatVnd(salePrice)}
            </p>
            <p className="mt-2 text-sm text-slate-300">
              {product.description}
            </p>
          </div>

          <ProductDetailActions
            product={{
              id: product.id,
              sku: product.sku,
              slug: product.slug,
              name: product.name,
              brand: product.brand,
              categoryCode: product.category.code,
              imageUrl: product.imageUrl,
              salePrice,
              stockQty: product.stockQty,
            }}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-xs text-slate-300">
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" />
              <span>Bảo hành chính hãng 36 tháng • Đổi mới 30 ngày đầu</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-xs text-slate-300">
              <Truck className="h-5 w-5 shrink-0 text-cyan-400" />
              <span>Giao hỏa tốc 2h nội thành TP.HCM • Miễn phí lắp ráp</span>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Specs Table */}
      <Card className="border-slate-800/80 bg-slate-900/70">
        <CardContent className="p-6">
          <h2 className="mb-4 text-lg font-bold text-slate-50">
            Thông số kỹ thuật chi tiết
          </h2>
          <Table>
            <TableBody>
              {specRows.map((row) => (
                <TableRow key={row.label} className="border-slate-800">
                  <TableCell className="w-48 font-medium text-slate-400">
                    {row.label}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-slate-100">
                    {row.value}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Co-purchased Products */}
      {coProducts.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-50">
            Linh kiện thường được mua kèm
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {coProducts.map((p) => (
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
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="h-96 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" />
        </div>
      }
    >
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
