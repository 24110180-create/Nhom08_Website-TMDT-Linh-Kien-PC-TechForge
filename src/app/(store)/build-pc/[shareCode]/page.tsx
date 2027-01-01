import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BuildPcStudio } from "@/components/store/build-pc-studio";
import { loadCatalogFromManifest } from "@/lib/catalog-manifest";

export const metadata: Metadata = {
  title: "Cấu hình Build PC chia sẻ | TechForge PC",
  description: "Xem và chỉnh sửa cấu hình PC được chia sẻ từ TechForge Build PC Studio.",
};

interface ShareBuildPageProps {
  params: Promise<{ shareCode: string }>;
}

async function ShareBuildContent({ params }: ShareBuildPageProps) {
  const { shareCode } = await params;
  const items = loadCatalogFromManifest();

  return (
    <div className="space-y-2">
      <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between px-3 pt-4 sm:px-5 lg:px-6">
        <Link
          href="/build-pc"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-rose-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại Build PC Studio
        </Link>
        <span className="font-mono text-xs text-emerald-400">Share Code: {shareCode}</span>
      </div>
      <BuildPcStudio items={items} initialShareCode={shareCode} />
    </div>
  );
}

export default function ShareBuildPage(props: ShareBuildPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1600px] px-3 py-8 sm:px-5 lg:px-6">
          Đang tải cấu hình chia sẻ...
        </div>
      }
    >
      <ShareBuildContent params={props.params} />
    </Suspense>
  );
}
