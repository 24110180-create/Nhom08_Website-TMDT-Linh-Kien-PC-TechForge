import { Suspense } from "react";
import type { Metadata } from "next";
import { BuildPcStudio } from "@/components/store/build-pc-studio";
import { loadCatalogFromManifest } from "@/lib/catalog-manifest";

export const metadata: Metadata = {
  title: "Build PC Studio — Kiểm tra tương thích 8 khe | TechForge PC",
  description:
    "Tự cấu hình PC theo 8 nhóm linh kiện, ước tính TDP & công suất PSU, lưu cấu hình và thêm nhanh vào giỏ hàng.",
};

interface BuildPcPageProps {
  searchParams: Promise<{
    slot?: string;
    sku?: string;
  }>;
}

async function BuildPcContent({ searchParams }: BuildPcPageProps) {
  const params = await searchParams;
  const items = loadCatalogFromManifest();
  const skuIndex = params.sku ? Number(params.sku) : undefined;

  return (
    <BuildPcStudio
      items={items}
      initialSlot={params.slot}
      initialSkuIndex={Number.isFinite(skuIndex) ? skuIndex : undefined}
    />
  );
}

export default function BuildPcPage(props: BuildPcPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1600px] px-3 py-8 sm:px-5 lg:px-6">
          Đang tải Build PC Studio...
        </div>
      }
    >
      <BuildPcContent searchParams={props.searchParams} />
    </Suspense>
  );
}
