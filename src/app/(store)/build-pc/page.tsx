import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { BuildPcStudio } from "@/components/build-pc/build-pc-studio";
import { queryProducts, type PublicProductDTO } from "@/lib/catalog";
import type { CategoryCode } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Build PC Tự động — Kiểm tra tương thích & Xuất PDF ký số QR",
  description:
    "Tự lắp ráp 8 linh kiện PC cốt lõi kiểm tra tương thích CPU-Mainboard-RAM-Case-PSU thời gian thực, 1-Click Preset Builds, chia sẻ link và xuất báo giá PDF ký số SHA-256.",
  openGraph: {
    title: "Build PC Tự động — TechForge PC",
    description:
      "Tự lắp ráp 8 linh kiện PC cốt lõi, kiểm tra tương thích thời gian thực, chia sẻ cấu hình và xuất báo giá PDF ký số SHA-256.",
    type: "website",
    locale: "vi_VN",
    siteName: "TechForge PC",
  },
};

async function BuildPcContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const shareCode = typeof sp.share === "string" ? sp.share.trim().toUpperCase() : "";
  const addSlug = typeof sp.add === "string" ? sp.add.trim() : "";

  const allResult = await queryProducts({ limit: 48, page: 1 });
  const page2Result =
    allResult.pagination.totalPages > 1
      ? await queryProducts({ limit: 48, page: 2 })
      : null;
  const allProducts: PublicProductDTO[] = [
    ...allResult.items,
    ...(page2Result?.items ?? []),
  ];
  const byId = new Map(allProducts.map((p) => [p.id, p]));

  let initialBuildName: string | undefined;
  let initialSelected:
    | Partial<Record<CategoryCode, { product: PublicProductDTO; quantity: number }>>
    | undefined;

  if (shareCode) {
    const shared = await prisma.pcBuild.findUnique({
      where: { shareCode },
      include: { items: true },
    });
    if (shared) {
      initialBuildName = shared.name;
      initialSelected = {};
      for (const it of shared.items) {
        const p = byId.get(it.productId);
        if (p) {
          initialSelected[it.slotCode] = { product: p, quantity: it.quantity };
        }
      }
    }
  }

  const initialAddProduct = addSlug
    ? allProducts.find((p) => p.slug === addSlug) ?? null
    : null;

  return (
    <BuildPcStudio
      allProducts={allProducts}
      initialBuildName={initialBuildName}
      initialShareCode={shareCode || undefined}
      initialSelected={initialSelected}
      initialAddProduct={initialAddProduct}
    />
  );
}

export default function BuildPcPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5 px-3 py-6 sm:px-5 lg:px-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
          Công cụ <span className="text-[#E11D48]">Build PC Tự động</span>
        </h1>
        <p className="mt-1 text-xs text-[#475569] sm:text-sm">
          Tự động kiểm tra 4 quy tắc Socket, Chuẩn/Khe RAM, Kích thước Main–Case và Thanh đo công
          suất PSU. Xuất báo giá PDF có mã QR &amp; chữ ký số ngay không cần đăng nhập.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-32 animate-pulse rounded-2xl bg-white" />
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="h-96 animate-pulse rounded-2xl bg-white lg:col-span-8" />
              <div className="h-96 animate-pulse rounded-2xl bg-white lg:col-span-4" />
            </div>
          </div>
        }
      >
        <BuildPcContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
