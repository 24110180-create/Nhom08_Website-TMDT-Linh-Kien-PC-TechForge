import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Sparkles, Wrench } from "lucide-react";
import { ProductImage } from "@/components/shared/product-image";
import { ProductCard } from "@/components/store/product-card";
import { queryProducts } from "@/lib/catalog";
import prisma from "@/lib/prisma";

async function CampaignContent({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const campaign = await prisma.campaign.findUnique({ where: { slug } });
  if (!campaign || !campaign.isActive) notFound();

  const result = await queryProducts({ sort: "discount", limit: 8 });

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-slate-900">
        <div className="relative min-h-[280px] sm:min-h-[340px]">
          <ProductImage
            src={campaign.bannerUrl}
            alt={campaign.name}
            priority
            className="h-full w-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-900/70 to-transparent" />
          <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-10">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#E11D48] px-3 py-1 font-mono text-xs font-bold text-white">
              <Sparkles className="h-3.5 w-3.5" />
              {campaign.discountBadge}
            </span>
            <h1 className="mt-3 max-w-2xl text-2xl font-extrabold text-white sm:text-4xl">
              {campaign.name}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-200">{campaign.description}</p>
            <p className="mt-2 font-mono text-[11px] text-emerald-300">
              UTM Campaign: {campaign.utmCampaign} · Tự động gắn Attribution vào đơn hàng
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/build-pc"
                className="inline-flex items-center gap-2 rounded-lg bg-[#E11D48] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#BE123C]"
              >
                <Wrench className="h-4 w-4" />
                Lắp bộ PC theo chiến dịch
              </Link>
              <Link
                href="/products?sort=discount"
                className="rounded-lg bg-white/15 px-5 py-2.5 text-sm font-bold text-white backdrop-blur-sm hover:bg-white/25"
              >
                Xem toàn bộ khuyến mãi
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-extrabold text-[#0F172A]">
          Linh kiện ưu đãi trong chương trình
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {result.items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}

export default function CampaignLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="mx-auto w-full max-w-[1600px] px-3 py-6 sm:px-5 lg:px-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <CampaignContent params={params} />
      </Suspense>
    </div>
  );
}
