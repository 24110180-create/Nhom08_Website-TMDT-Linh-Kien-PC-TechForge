import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductsCatalog } from "@/components/store/products-catalog";
import { loadCatalogFromManifest } from "@/lib/catalog-manifest";

export const metadata: Metadata = {
  title: "Danh mục Linh kiện PC | TechForge PC",
  description:
    "Tìm kiếm và lọc 75 SKU linh kiện PC thuộc 11 danh mục: CPU, Mainboard, RAM, VGA, SSD, PSU, Case, Tản nhiệt, Màn hình, Bàn phím, Chuột.",
};

interface ProductsPageProps {
  searchParams: Promise<{
    category?: string;
    promo?: string;
    q?: string;
    sku?: string;
  }>;
}

async function ProductsContent({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const items = loadCatalogFromManifest();

  return (
    <ProductsCatalog
      items={items}
      initialCategory={params.category}
      initialPromo={params.promo}
      initialQuery={params.q}
      initialSku={params.sku}
    />
  );
}

export default function ProductsPage(props: ProductsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1600px] px-3 py-8 sm:px-5 lg:px-6">
          Đang tải danh mục linh kiện...
        </div>
      }
    >
      <ProductsContent searchParams={props.searchParams} />
    </Suspense>
  );
}
