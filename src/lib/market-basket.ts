
import type { CategoryCode } from "@/generated/prisma/client";

type BasketProduct = {
  id: string;
  sku: string;
  name: string;
  category: {
    code: CategoryCode;
  };
};

type BasketOrder = {
  status: string;
  items: {
    productId: string;
    product: BasketProduct;
  }[];
};

export type MarketBasketNode = {
  id: string;
  sku: string;
  name: string;
  category: CategoryCode;
  orderCount: number;
};

export type MarketBasketEdge = {
  source: string;
  target: string;
  count: number;
  supportPct: number;
  confidenceAB: number;
  confidenceBA: number;
  lift: number;
};

export type MarketBasketPair = MarketBasketEdge & {
  productA: MarketBasketNode;
  productB: MarketBasketNode;
};

type MarketBasketOptions = {
  categoryFilter?: CategoryCode | null;
  maxNodes?: number;
  maxEdges?: number;
  maxPairs?: number;
  minPairCount?: number;
};

function round(value: number, digits = 2): number {
  return Number(value.toFixed(digits));
}

export function analyzeMarketBasket(
  orders: BasketOrder[],
  options: MarketBasketOptions = {},
) {
  const {
    categoryFilter = null,
    maxNodes = 20,
    maxEdges = 32,
    maxPairs = 50,
    minPairCount = 1,
  } = options;

  const productMap = new Map<string, MarketBasketNode>();

  const pairMap = new Map<
    string,
    {
      source: string;
      target: string;
      count: number;
    }
  >();

  let totalOrderCount = 0;
  let basketOrderCount = 0;

  // 1. Thống kê giao dịch và sản phẩm
  for (const order of orders) {
    if (order.status === "CANCELLED") continue;

    const uniqueProducts = Array.from(
      new Map(
        order.items.map((item) => [
          item.productId,
          item.product,
        ]),
      ).values(),
    );

    if (uniqueProducts.length === 0) continue;

    totalOrderCount += 1;

    if (uniqueProducts.length >= 2) {
      basketOrderCount += 1;
    }

    for (const product of uniqueProducts) {
      const existing = productMap.get(product.id);

      if (existing) {
        existing.orderCount += 1;
      } else {
        productMap.set(product.id, {
          id: product.id,
          sku: product.sku,
          name: product.name,
          category: product.category.code,
          orderCount: 1,
        });
      }
    }

    // 2. Tạo các cặp sản phẩm trong cùng đơn hàng
    for (let i = 0; i < uniqueProducts.length; i++) {
      for (let j = i + 1; j < uniqueProducts.length; j++) {
        const a = uniqueProducts[i];
        const b = uniqueProducts[j];

        const [first, second] =
          a.id < b.id ? [a, b] : [b, a];

        const key = JSON.stringify([
          first.id,
          second.id,
        ]);

        const existing = pairMap.get(key);

        if (existing) {
          existing.count += 1;
        } else {
          pairMap.set(key, {
            source: first.id,
            target: second.id,
            count: 1,
          });
        }
      }
    }
  }

  // 3. Tính Support, Confidence và Lift
  const allPairs: MarketBasketPair[] = [];

  for (const pair of pairMap.values()) {
    if (pair.count < minPairCount) continue;

    const productA = productMap.get(pair.source);
    const productB = productMap.get(pair.target);

    if (!productA || !productB) continue;

    // Bộ lọc danh mục chỉ giới hạn cặp hiển thị,
    // không thay đổi tập giao dịch dùng tính chỉ số.
    if (
      categoryFilter &&
      productA.category !== categoryFilter &&
      productB.category !== categoryFilter
    ) {
      continue;
    }

    const supportPct =
      totalOrderCount > 0
        ? (pair.count / totalOrderCount) * 100
        : 0;

    const confidenceAB =
      productA.orderCount > 0
        ? (pair.count / productA.orderCount) * 100
        : 0;

    const confidenceBA =
      productB.orderCount > 0
        ? (pair.count / productB.orderCount) * 100
        : 0;

    const denominator =
      productA.orderCount * productB.orderCount;

    const lift =
      denominator > 0
        ? (pair.count * totalOrderCount) / denominator
        : 0;

    allPairs.push({
      source: pair.source,
      target: pair.target,
      count: pair.count,
      supportPct: round(supportPct),
      confidenceAB: round(confidenceAB),
      confidenceBA: round(confidenceBA),
      lift: round(lift, 4),
      productA,
      productB,
    });
  }

  // 4. Xếp hạng theo số lần mua cùng
  allPairs.sort(
    (a, b) =>
      b.count - a.count ||
      a.productA.sku.localeCompare(b.productA.sku) ||
      a.productB.sku.localeCompare(b.productB.sku) ||
      a.source.localeCompare(b.source) ||
      a.target.localeCompare(b.target),
  );

  // 5. Xây dựng Network Graph
  const selectedNodeIds = new Set<string>();
  const edges: MarketBasketEdge[] = [];

  for (const pair of allPairs) {
    if (edges.length >= maxEdges) break;

    const requiredNodes =
      Number(!selectedNodeIds.has(pair.source)) +
      Number(!selectedNodeIds.has(pair.target));

    if (
      selectedNodeIds.size + requiredNodes >
      maxNodes
    ) {
      continue;
    }

    selectedNodeIds.add(pair.source);
    selectedNodeIds.add(pair.target);

    edges.push({
      source: pair.source,
      target: pair.target,
      count: pair.count,
      supportPct: pair.supportPct,
      confidenceAB: pair.confidenceAB,
      confidenceBA: pair.confidenceBA,
      lift: pair.lift,
    });
  }

  const nodes = Array.from(selectedNodeIds)
    .map((id) => productMap.get(id))
    .filter(
      (node): node is MarketBasketNode =>
        node !== undefined,
    );

  // 6. Trả về kết quả phân tích
  return {
    totalOrderCount,
    basketOrderCount,
    singleProductOrderCount:
      totalOrderCount - basketOrderCount,

    multiProductOrderPct:
      totalOrderCount > 0
        ? round(
            (basketOrderCount / totalOrderCount) * 100,
          )
        : 0,

    uniqueProductCount: productMap.size,
    totalPairCount: allPairs.length,

    nodes,
    edges,
    topPairs: allPairs.slice(0, maxPairs),
  };
}
