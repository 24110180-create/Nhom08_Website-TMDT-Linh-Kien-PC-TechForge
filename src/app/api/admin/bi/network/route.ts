import type { NextRequest } from "next/server";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { response } = await requireRole(request, ["ADMIN"], "/api/admin/bi/network");
  if (response) return response;

  try {
    const sp = request.nextUrl.searchParams;
    const days = Number(sp.get("days") ?? 180);
    const startDate = Number.isFinite(days) && days > 0 && days < 9999 ? new Date(Date.now() - days * 86_400_000) : null;
    const utm = sp.get("utm")?.trim() || "";

    const orders = await prisma.order.findMany({
      where: {
        status: { not: "CANCELLED" },
        ...(startDate ? { createdAt: { gte: startDate } } : {}),
        ...(utm && utm !== "ALL" ? { utmSource: utm } : {}),
      },
      select: {
        items: {
          select: {
            product: {
              select: {
                id: true,
                sku: true,
                name: true,
                category: { select: { code: true } },
              },
            },
          },
        },
      },
    });

    const nodeMeta = new Map<string, { id: string; name: string; sku: string; category: string; count: number }>();
    const pairCounts = new Map<string, { source: string; target: string; value: number }>();

    for (const order of orders) {
      const uniqueProducts = Array.from(
        new Map(order.items.map((it) => [it.product.id, it.product])).values(),
      );
      for (const p of uniqueProducts) {
        const cur = nodeMeta.get(p.id) ?? {
          id: p.id,
          name: p.name.length > 28 ? `${p.name.slice(0, 27)}…` : p.name,
          sku: p.sku,
          category: p.category.code,
          count: 0,
        };
        cur.count += 1;
        nodeMeta.set(p.id, cur);
      }

      for (let i = 0; i < uniqueProducts.length; i++) {
        for (let j = i + 1; j < uniqueProducts.length; j++) {
          const [a, b] = [uniqueProducts[i].id, uniqueProducts[j].id].sort();
          const key = `${a}__${b}`;
          const existing = pairCounts.get(key) ?? { source: a, target: b, value: 0 };
          existing.value += 1;
          pairCounts.set(key, existing);
        }
      }
    }

    const topLinks = Array.from(pairCounts.values())
      .sort((a, b) => b.value - a.value)
      .slice(0, 20);

    const activeNodeIds = new Set<string>();
    for (const l of topLinks) {
      activeNodeIds.add(l.source);
      activeNodeIds.add(l.target);
    }

    const nodes = Array.from(activeNodeIds)
      .map((id) => nodeMeta.get(id)!)
      .filter(Boolean);

    return apiSuccess({
      nodes,
      links: topLinks.map((l) => ({
        source: nodeMeta.get(l.source)?.name ?? l.source,
        target: nodeMeta.get(l.target)?.name ?? l.target,
        sourceSku: nodeMeta.get(l.source)?.sku ?? "",
        targetSku: nodeMeta.get(l.target)?.sku ?? "",
        value: l.value,
      })),
    });
  } catch {
    return apiServerError("Không thể tổng hợp biểu đồ Network mua kèm.");
  }
}
