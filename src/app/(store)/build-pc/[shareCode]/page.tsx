import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ChevronRight, XCircle, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SharedBuildActions } from "@/components/build-pc/shared-build-actions";
import { formatVnd } from "@/lib/format";
import prisma from "@/lib/prisma";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shareCode: string }>;
}): Promise<Metadata> {
  const { shareCode } = await params;
  const build = await prisma.pcBuild.findUnique({ where: { shareCode } });
  if (!build) return { title: "Không tìm thấy cấu hình PC" };
  return {
    title: `${build.buildName} (${build.shareCode})`,
    description: `Cấu hình PC ${build.targetSegment} trị giá ${formatVnd(Number(build.totalPrice))} tại TechForge PC.`,
  };
}

async function SharedBuildContent({
  params,
}: {
  params: Promise<{ shareCode: string }>;
}) {
  const { shareCode } = await params;
  const build = await prisma.pcBuild.findUnique({
    where: { shareCode },
    include: {
      items: {
        include: {
          product: { include: { category: true } },
        },
      },
    },
  });

  if (!build) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <nav className="flex items-center gap-1.5 text-xs text-slate-400">
        <Link href="/" className="hover:text-cyan-300">
          Trang chủ
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/build-pc" className="hover:text-cyan-300">
          Build PC Studio
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-mono text-slate-200">{build.shareCode}</span>
      </nav>

      <Card className="border-cyan-500/35 bg-slate-900/80">
        <CardContent className="space-y-5 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="border border-cyan-500/40 bg-cyan-500/15 font-mono text-cyan-300">
                  {build.targetSegment}
                </Badge>
                <Badge
                  className={
                    build.isCompatible
                      ? "gap-1 border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "gap-1 border border-rose-500/40 bg-rose-500/15 text-rose-300"
                  }
                >
                  {build.isCompatible ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" />
                  )}
                  {build.isCompatible ? "Tương thích 100%" : "Cần kiểm tra lại"}
                </Badge>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-amber-300">
                  <Zap className="h-3.5 w-3.5" />
                  {build.totalWattage}W ước tính
                </span>
              </div>
              <h1 className="text-2xl font-bold text-slate-50">{build.buildName}</h1>
              <p className="font-mono text-xs text-slate-400">
                Mã chia sẻ: {build.shareCode}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs uppercase text-slate-400">Tổng giá trị bộ máy</p>
              <p className="font-mono text-3xl font-extrabold text-emerald-400">
                {formatVnd(Number(build.totalPrice))}
              </p>
            </div>
          </div>

          <SharedBuildActions
            shareCode={build.shareCode}
            items={build.items.map((item) => ({
              quantity: item.quantity,
              item: {
                productId: item.product.id,
                sku: item.product.sku,
                slug: item.product.slug,
                name: item.product.name,
                brand: item.product.brand,
                categoryCode: item.product.category.code,
                imageUrl: item.product.imageUrl,
                salePrice: Number(item.product.salePrice),
                stockQty: item.product.stockQty,
              },
            }))}
          />
        </CardContent>
      </Card>

      <Card className="border-slate-800 bg-slate-900/75">
        <CardContent className="p-5">
          <h2 className="mb-4 text-lg font-bold text-slate-50">
            Danh sách linh kiện trong cấu hình
          </h2>
          <Table>
            <TableHeader>
              <TableRow className="border-slate-800">
                <TableHead className="text-slate-400">Hạng mục</TableHead>
                <TableHead className="text-slate-400">Linh kiện</TableHead>
                <TableHead className="text-right text-slate-400">SL</TableHead>
                <TableHead className="text-right text-slate-400">Thành tiền</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {build.items.map((item) => (
                <TableRow key={item.id} className="border-slate-800">
                  <TableCell className="font-mono text-xs font-bold text-cyan-400">
                    {item.slotRole}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="font-medium text-slate-100 hover:text-cyan-300"
                    >
                      {item.product.name}
                    </Link>
                    <p className="font-mono text-[11px] text-slate-500">
                      {item.product.sku}
                    </p>
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {item.quantity}
                  </TableCell>
                  <TableCell className="text-right font-mono font-semibold text-emerald-400">
                    {formatVnd(Number(item.product.salePrice) * item.quantity)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

export default function SharedBuildPage({
  params,
}: {
  params: Promise<{ shareCode: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <div className="h-96 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" />
        </div>
      }
    >
      <SharedBuildContent params={params} />
    </Suspense>
  );
}
