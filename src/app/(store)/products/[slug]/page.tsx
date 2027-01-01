import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/store/product-detail-client";
import { loadCatalogFromManifest } from "@/lib/catalog-manifest";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const items = loadCatalogFromManifest();
  const product = items.find((item) => item.slug === slug);

  if (!product) {
    return { title: "Không tìm thấy sản phẩm | TechForge PC" };
  }

  return {
    title: `${product.name} (${product.sku}) | TechForge PC`,
    description: `${product.specSummary} — ${product.brand}, giá chính hãng tại TechForge PC.`,
    openGraph: {
      title: `${product.name} | TechForge PC`,
      description: `${product.specSummary} — ${product.brand}, giá chính hãng tại TechForge PC.`,
      images: product.image ? [{ url: product.image }] : undefined,
    },
  };
}

async function ProductDetailContent({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const items = loadCatalogFromManifest();
  const product = items.find((item) => item.slug === slug);

  if (!product) {
    notFound();
  }

  const related = items
    .filter((item) => item.category === product.category && item.slug !== product.slug)
    .slice(0, 4);

  return <ProductDetailClient product={product} related={related} />;
}

export default function ProductDetailPage(props: ProductDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1600px] px-3 py-8 sm:px-5 lg:px-6">
          Đang tải thông tin sản phẩm...
        </div>
      }
    >
      <ProductDetailContent params={props.params} />
    </Suspense>
  );
}
