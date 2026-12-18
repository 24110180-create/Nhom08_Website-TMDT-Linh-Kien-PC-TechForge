import { Suspense } from "react";
import type { Metadata } from "next";
import {
  BuildPcStudio,
  type StudioProduct,
  type StudioSelection,
} from "@/components/build-pc/build-pc-studio";
import type { CategorySlot } from "@/lib/compatibility";
import prisma from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Build PC Studio — Tự động kiểm tra tương thích",
  description:
    "Công cụ Build PC tự động kiểm tra Socket, RAM DDR4/DDR5, PSU 1.25× TDP, kích thước VGA/Case, AI Advisor và xuất báo giá PDF ký số.",
};

async function BuildPcLoader({
  searchParams,
}: {
  searchParams: Promise<{ add?: string; clone?: string; segment?: string }>;
}) {
  const sp = await searchParams;
  const rows = await prisma.product.findMany({
    where: { isActive: true },
    include: { category: true, spec: true },
    orderBy: [{ category: { sortOrder: "asc" } }, { salePrice: "asc" }],
  });

  const products: StudioProduct[] = rows.map((p) => ({
    id: p.id,
    sku: p.sku,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
    imageUrl: p.imageUrl,
    salePrice: Number(p.salePrice),
    stockQty: p.stockQty,
    ratingAvg: p.ratingAvg,
    categoryCode: p.category.code as CategorySlot,
    spec: p.spec
      ? {
          socket: p.spec.socket,
          ramType: p.spec.ramType,
          ramSlots: p.spec.ramSlots,
          maxRamGb: p.spec.maxRamGb,
          ramCapacityGb: p.spec.ramCapacityGb,
          tdpWatt: p.spec.tdpWatt,
          psuWattage: p.spec.psuWattage,
          formFactor: p.spec.formFactor,
          vgaLengthMm: p.spec.vgaLengthMm,
          caseMaxVgaMm: p.spec.caseMaxVgaMm,
          specJson: (p.spec.specJson as Record<string, unknown> | null) ?? null,
        }
      : null,
  }));

  const productMap = new Map(products.map((p) => [p.id, p]));
  let initialSelections: StudioSelection[] = [];
  let initialBuildName = "Cấu hình TechForge PC";

  if (sp.clone) {
    const cloned = await prisma.pcBuild.findUnique({
      where: { shareCode: sp.clone },
      include: { items: true },
    });
    if (cloned) {
      initialBuildName = `${cloned.buildName} (Bản sao)`;
      initialSelections = cloned.items
        .map((item) => {
          const prod = productMap.get(item.productId);
          if (!prod) return null;
          return {
            slotRole: item.slotRole as CategorySlot,
            quantity: item.quantity,
            product: prod,
          };
        })
        .filter((x): x is StudioSelection => Boolean(x));
    }
  } else if (sp.add) {
    const added = productMap.get(sp.add);
    if (added) {
      initialSelections = [
        { slotRole: added.categoryCode, quantity: 1, product: added },
      ];
    }
  }

  const segment =
    sp.segment === "GAMING" || sp.segment === "WORKSTATION" || sp.segment === "OFFICE"
      ? sp.segment
      : undefined;

  return (
    <BuildPcStudio
      products={products}
      initialSelections={initialSelections}
      initialBuildName={initialBuildName}
      initialSegment={segment}
    />
  );
}

export default function BuildPcPage({
  searchParams,
}: {
  searchParams: Promise<{ add?: string; clone?: string; segment?: string }>;
}) {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          TechForge Build PC Studio
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Lắp ráp 8 hạng mục linh kiện với thuật toán kiểm tra tương thích phần cứng và báo giá PDF ký số RSA/SHA-256
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-[520px] animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" />
        }
      >
        <BuildPcLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
