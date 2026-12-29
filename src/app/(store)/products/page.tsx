import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { ProductsCatalog } from "@/components/store/products-catalog";
import { getCategoriesWithCounts, queryProducts } from "@/lib/catalog";
import { CATEGORY_META } from "@/lib/specs-display";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const catRaw = typeof sp.category === "string" ? sp.category.toUpperCase() : "";
  const qRaw = typeof sp.q === "string" ? sp.q.trim() : "";
  const meta = catRaw ? CATEGORY_META[catRaw as keyof typeof CATEGORY_META] : undefined;

  if (qRaw) {
    return {
      title: `Tìm kiếm "${qRaw}"`,
      description: `Kết quả tìm kiếm linh kiện PC chính hãng cho từ khóa "${qRaw}" tại TechForge PC.`,
    };
  }
  if (meta) {
    return {
      title: meta.label,
      description: `${meta.description}. Lọc đa tiêu chí theo thông số kỹ thuật chuẩn tương thích Build PC.`,
    };
  }
  return {
    title: "Danh mục 11 nhóm Linh kiện PC & Ngoại vi",
    description:
      "Khám phá hơn 75 linh kiện PC chính hãng: CPU, Mainboard, RAM, VGA, SSD, PSU, Case, Tản nhiệt, Màn hình, Bàn phím & Chuột.",
  };
}

function strParam(val: string | string[] | undefined): string {
  return typeof val === "string" ? val : "";
}

async function CatalogContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const category = strParam(sp.category).toUpperCase() || "ALL";
  const q = strParam(sp.q);
  const brand = strParam(sp.brand);
  const socket = strParam(sp.socket);
  const ramType = strParam(sp.ramType);
  const capacity = strParam(sp.capacity);
  const wattage = strParam(sp.wattage);
  const formFactor = strParam(sp.formFactor);
  const minPrice = strParam(sp.minPrice);
  const maxPrice = strParam(sp.maxPrice);
  const inStock = sp.inStock === "true" || sp.inStock === "1";
  const sort = strParam(sp.sort) || "featured";
  const page = Math.max(1, Number(strParam(sp.page)) || 1);

  const [categories, result] = await Promise.all([
    getCategoriesWithCounts(),
    queryProducts({
      category,
      q,
      brand,
      socket,
      ramType,
      capacity,
      wattage,
      formFactor,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      inStock,
      sort,
      page,
      limit: 16,
    }),
  ]);

  const activeMeta =
    category !== "ALL"
      ? CATEGORY_META[category as keyof typeof CATEGORY_META]
      : undefined;

  return (
    <div className="space-y-5">
      {/* Breadcrumb + Heading */}
      <div className="space-y-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#475569]">
          <Link href="/" className="hover:text-[#E11D48]">
            Trang chủ
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/products" className={activeMeta ? "hover:text-[#E11D48]" : "font-bold text-[#0F172A]"}>
            Linh kiện PC
          </Link>
          {activeMeta && (
            <>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-bold text-[#0F172A]">{activeMeta.label}</span>
            </>
          )}
        </nav>

        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            {q
              ? `Kết quả tìm kiếm: "${q}"`
              : activeMeta
                ? activeMeta.label
                : "Danh mục Linh kiện PC & Thiết bị ngoại vi"}
          </h1>
          <p className="mt-1 text-xs text-[#475569] sm:text-sm">
            {activeMeta
              ? activeMeta.description
              : "Lọc nhanh theo Hãng, Socket, Chuẩn RAM, Dung lượng, Công suất nguồn PSU & Form Factor."}
          </p>
        </div>
      </div>

      <ProductsCatalog
        key={JSON.stringify({
          category,
          q,
          brand,
          socket,
          ramType,
          capacity,
          wattage,
          formFactor,
          minPrice,
          maxPrice,
          inStock,
          sort,
          page: result.pagination.page,
        })}
        categories={categories}
        initialItems={result.items}
        initialFacets={result.facets}
        initialPagination={result.pagination}
        initialFilters={{
          category,
          q,
          brand,
          socket,
          ramType,
          capacity,
          wattage,
          formFactor,
          minPrice,
          maxPrice,
          inStock,
          sort,
          page: result.pagination.page,
        }}
      />
    </div>
  );
}

export default function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto w-full max-w-[1600px] px-3 py-6 sm:px-5 lg:px-6">
      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-16 w-80 animate-pulse rounded-xl bg-white" />
            <div className="flex gap-6">
              <div className="hidden h-[560px] w-64 animate-pulse rounded-2xl bg-white lg:block" />
              <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="h-80 animate-pulse rounded-xl bg-white" />
                ))}
              </div>
            </div>
          </div>
        }
      >
        <CatalogContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
