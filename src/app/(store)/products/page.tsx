import { Suspense } from "react";
import type { Metadata } from "next";
import {
  ProductsCatalog,
  type CatalogProductView,
} from "@/components/store/products-catalog";
import prisma from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Danh mục Linh kiện PC",
  description:
    "Tìm kiếm và lọc 64+ linh kiện PC chính hãng theo danh mục, hãng, khoảng giá, socket CPU và chuẩn RAM DDR4/DDR5.",
};

async function ProductsCatalogLoader({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const rows = await prisma.product.findMany({
    where: { isActive: true },
    include: { category: true, spec: true },
    orderBy: [{ reviewCount: "desc" }, { salePrice: "asc" }],
  });

  const products: CatalogProductView[] = rows.map((p) => ({
    id: p.id,
    sku: p.sku,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
    description: p.description,
    imageUrl: p.imageUrl,
    salePrice: Number(p.salePrice),
    stockQty: p.stockQty,
    ratingAvg: p.ratingAvg,
    reviewCount: p.reviewCount,
    categoryCode: p.category.code,
    categoryName: p.category.name,
    socket: p.spec?.socket ?? null,
    ramType: p.spec?.ramType ?? null,
  }));

  return (
    <ProductsCatalog
      initialProducts={products}
      initialCategory={sp.category || "ALL"}
      initialQuery={sp.q || ""}
    />
  );
}

export default function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          Kho Linh kiện PC &amp; Thiết bị Công nghệ
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Lọc đa tiêu chí theo danh mục, hãng, khoảng giá, Socket và chuẩn RAM
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" />
        }
      >
        <ProductsCatalogLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
