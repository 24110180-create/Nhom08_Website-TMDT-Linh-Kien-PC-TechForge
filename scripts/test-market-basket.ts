
import assert from "node:assert/strict";
import { analyzeMarketBasket } from "../src/lib/market-basket";

type BasketOrder = Parameters<typeof analyzeMarketBasket>[0][number];
type BasketProduct = BasketOrder["items"][number]["product"];

const cpu: BasketProduct = {
  id: "A",
  sku: "CPU-001",
  name: "Test CPU",
  category: { code: "CPU" },
};

const ram: BasketProduct = {
  id: "B",
  sku: "RAM-001",
  name: "Test RAM",
  category: { code: "RAM" },
};

const mainboard: BasketProduct = {
  id: "C",
  sku: "MAINBOARD-001",
  name: "Test Mainboard",
  category: { code: "MAINBOARD" },
};

function makeOrder(
  products: BasketProduct[],
  status = "DELIVERED",
): BasketOrder {
  return {
    status,
    items: products.map((product) => ({
      productId: product.id,
      product,
    })),
  };
}

// 5 giao dịch hợp lệ, 4 giỏ đa món.
// CPU xuất hiện trong 4 giao dịch.
// RAM xuất hiện trong 3 giao dịch.
// CPU và RAM xuất hiện cùng trong 3 giao dịch.
const orders: BasketOrder[] = [
  makeOrder([cpu, ram, mainboard]),
  makeOrder([cpu, ram]),
  makeOrder([cpu, cpu, ram]),
  makeOrder([cpu]),
  makeOrder([ram, mainboard], "CANCELLED"),
  makeOrder([]),
  makeOrder([mainboard, ram]),
];

// RAM thực tế xuất hiện trong 4 giao dịch hợp lệ.
const result = analyzeMarketBasket(orders);

let passed = 0;
let failed = 0;

function test(name: string, run: () => void) {
  try {
    run();
    passed += 1;
    console.log(`[PASS] ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`[FAIL] ${name}`);
    console.error(error);
  }
}

function getPair(a: string, b: string) {
  const pair = result.topPairs.find(
    (p) => p.source === a && p.target === b,
  );

  assert.ok(pair, `Pair ${a}-${b} not found`);
  return pair;
}

test("01 - Transaction and basket counts", () => {
  assert.equal(result.totalOrderCount, 5);
  assert.equal(result.basketOrderCount, 4);
  assert.equal(result.singleProductOrderCount, 1);
  assert.equal(result.multiProductOrderPct, 80);
});

test("02 - Deduplicate products within an order", () => {
  const pair = getPair("A", "B");

  assert.equal(pair.count, 3);
  assert.equal(pair.productA.orderCount, 4);
  assert.equal(pair.productB.orderCount, 4);

  assert.ok(
    result.topPairs.every(
      (p) => p.source !== p.target,
    ),
  );
});

test("03 - Exclude cancelled orders", () => {
  const data = analyzeMarketBasket([
    makeOrder([cpu, ram], "CANCELLED"),
    makeOrder([cpu]),
  ]);

  assert.equal(data.totalOrderCount, 1);
  assert.equal(data.basketOrderCount, 0);
  assert.equal(data.topPairs.length, 0);
});

test("04 - Exclude empty orders", () => {
  const data = analyzeMarketBasket([
    makeOrder([]),
    makeOrder([cpu, ram]),
  ]);

  assert.equal(data.totalOrderCount, 1);
  assert.equal(data.basketOrderCount, 1);
});

test("05 - Calculate support correctly", () => {
  const pair = getPair("A", "B");

  // 3 / 5 * 100 = 60%
  assert.equal(pair.supportPct, 60);
});

test("06 - Calculate directional confidence", () => {
  const pair = getPair("A", "C");

  // A -> C: 1 / 4 = 25%
  // C -> A: 1 / 2 = 50%
  assert.equal(pair.confidenceAB, 25);
  assert.equal(pair.confidenceBA, 50);
});

test("07 - Calculate lift correctly", () => {
  const pair = getPair("A", "B");

  // (3 * 5) / (4 * 4) = 0.9375
  assert.equal(pair.lift, 0.9375);
});

test("08 - Category filter preserves metrics", () => {
  const filtered = analyzeMarketBasket(orders, {
    categoryFilter: "CPU",
  });

  assert.equal(filtered.totalOrderCount, 5);
  assert.equal(filtered.totalPairCount, 2);

  assert.ok(
    filtered.topPairs.every(
      (p) =>
        p.productA.category === "CPU" ||
        p.productB.category === "CPU",
    ),
  );

  const original = getPair("A", "B");

  const filteredPair = filtered.topPairs.find(
    (p) => p.source === "A" && p.target === "B",
  );

  assert.ok(filteredPair);
  assert.equal(filteredPair.supportPct, original.supportPct);
  assert.equal(filteredPair.confidenceAB, original.confidenceAB);
  assert.equal(filteredPair.confidenceBA, original.confidenceBA);
  assert.equal(filteredPair.lift, original.lift);
});

test("09 - Rank pairs by co-occurrence count", () => {
  assert.equal(result.topPairs[0].source, "A");
  assert.equal(result.topPairs[0].target, "B");
  assert.equal(result.topPairs[0].count, 3);

  for (let i = 1; i < result.topPairs.length; i++) {
    assert.ok(
      result.topPairs[i - 1].count >=
        result.topPairs[i].count,
    );
  }
});

test("10 - Graph limits and valid edge endpoints", () => {
  const limited = analyzeMarketBasket(orders, {
    maxNodes: 2,
    maxEdges: 1,
    maxPairs: 1,
  });

  assert.equal(limited.nodes.length, 2);
  assert.equal(limited.edges.length, 1);
  assert.equal(limited.topPairs.length, 1);

  const nodeIds = new Set(
    limited.nodes.map((node) => node.id),
  );

  for (const edge of limited.edges) {
    assert.ok(nodeIds.has(edge.source));
    assert.ok(nodeIds.has(edge.target));
  }
});

test("11 - Handle empty dataset", () => {
  const empty = analyzeMarketBasket([]);

  assert.equal(empty.totalOrderCount, 0);
  assert.equal(empty.basketOrderCount, 0);
  assert.equal(empty.singleProductOrderCount, 0);
  assert.equal(empty.multiProductOrderPct, 0);
  assert.equal(empty.uniqueProductCount, 0);
  assert.equal(empty.totalPairCount, 0);

  assert.deepEqual(empty.nodes, []);
  assert.deepEqual(empty.edges, []);
  assert.deepEqual(empty.topPairs, []);
});

test("12 - Minimum pair frequency", () => {
  const filtered = analyzeMarketBasket(orders, {
    minPairCount: 3,
  });

  assert.equal(filtered.totalPairCount, 1);
  assert.equal(filtered.topPairs[0].count, 3);

  assert.ok(
    filtered.topPairs.every((p) => p.count >= 3),
  );
});

console.log("\n========================================");
console.log("MARKET BASKET ANALYSIS - TEST REPORT");
console.log(`Total:  ${passed + failed}`);
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log("========================================");

if (failed > 0) {
  process.exitCode = 1;
}
