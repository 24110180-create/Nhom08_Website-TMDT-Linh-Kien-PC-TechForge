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
  };
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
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