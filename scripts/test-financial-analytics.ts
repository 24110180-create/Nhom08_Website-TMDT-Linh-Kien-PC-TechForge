
import assert from "node:assert/strict";

import {
  calculateMarginPct,
  calculateGrowthPct,
  calculateItemFinancials,
  summarizeFinancialOrders,
  analyzeCategoryFinancials,
} from "../src/lib/financial-analytics";

type TestOrder = Parameters<
  typeof summarizeFinancialOrders
>[0][number];

type TestItem = TestOrder["items"][number];

function item(
  category: TestItem["product"]["category"]["code"],
  quantity: number,
  unitPrice: number,
  unitCost: number,
): TestItem {
  return {
    quantity,
    unitPrice,
    unitCost,
    product: {
      category: {
        code: category,
      },
    },
  };
}

const orders: TestOrder[] = [
  {
    id: "ORDER-01",
    status: "DELIVERED",
    buildId: "BUILD-01",
    items: [
      item("CPU", 2, 1000, 800),
      item("RAM", 1, 500, 300),
    ],
  },
  {
    id: "ORDER-02",
    status: "CONFIRMED",
    buildId: null,
    items: [
      item("CPU", 1, 1200, 900),
      item("VGA", 1, 2000, 2200),
    ],
  },
  {
    id: "ORDER-03",
    status: "CANCELLED",
    buildId: null,
    items: [
      item("CPU", 10, 1000, 800),
    ],
  },
  {
    id: "ORDER-04",
    status: "PENDING",
    buildId: null,
    items: [],
  },
];

let passed = 0;
let failed = 0;

function test(
  name: string,
  callback: () => void,
) {
  try {
    callback();
    passed++;
    console.log(`[PASS] ${name}`);
  } catch (error) {
    failed++;
    console.error(`[FAIL] ${name}`);
    console.error(error);
  }
}

console.log("\n=== FINANCIAL ANALYTICS TESTS ===\n");

const summary = summarizeFinancialOrders(orders);
const categories = analyzeCategoryFinancials(orders);

test("01 - Calculate item revenue", () => {
  const result = calculateItemFinancials(
    item("CPU", 2, 1000, 800),
  );

  assert.equal(result.revenue, 2000);
});

test("02 - Calculate item cost", () => {
  const result = calculateItemFinancials(
    item("CPU", 2, 1000, 800),
  );

  assert.equal(result.cost, 1600);
});

test("03 - Calculate item gross profit", () => {
  const result = calculateItemFinancials(
    item("CPU", 2, 1000, 800),
  );

  assert.equal(result.profit, 400);
});

test("04 - Calculate total revenue", () => {
  assert.equal(summary.revenue, 5700);
});

test("05 - Calculate total cost", () => {
  assert.equal(summary.cost, 5000);
});

test("06 - Calculate total gross profit", () => {
  assert.equal(summary.profit, 700);
});

test("07 - Calculate weighted profit margin", () => {
  assert.equal(summary.marginPct, 12.28);
});

test("08 - Exclude cancelled orders", () => {
  const result = summarizeFinancialOrders([
    orders[2],
  ]);

  assert.equal(result.revenue, 0);
  assert.equal(result.validOrders, 0);
});

test("09 - Exclude empty orders", () => {
  const result = summarizeFinancialOrders([
    orders[3],
  ]);

  assert.equal(result.validOrders, 0);
  assert.equal(result.revenue, 0);
});

test("10 - Count valid orders", () => {
  assert.equal(summary.validOrders, 2);
});

test("11 - Count total units sold", () => {
  assert.equal(summary.unitsSold, 5);
});

test("12 - Calculate average order value", () => {
  assert.equal(summary.aov, 2850);
});

test("13 - Count Build PC orders", () => {
  assert.equal(summary.buildOrders, 1);
});

test("14 - Filter financial data by CPU", () => {
  const result = summarizeFinancialOrders(
    orders,
    "CPU",
  );

  assert.equal(result.revenue, 3200);
  assert.equal(result.cost, 2500);
  assert.equal(result.profit, 700);
  assert.equal(result.unitsSold, 3);
  assert.equal(result.validOrders, 2);
  assert.equal(result.marginPct, 21.88);
});

test("15 - Filter category without sales", () => {
  const result = summarizeFinancialOrders(
    orders,
    "SSD",
  );

  assert.equal(result.revenue, 0);
  assert.equal(result.cost, 0);
  assert.equal(result.profit, 0);
  assert.equal(result.validOrders, 0);
  assert.equal(result.aov, 0);
});

test("16 - Handle negative gross profit", () => {
  const result = summarizeFinancialOrders(
    orders,
    "VGA",
  );

  assert.equal(result.profit, -200);
  assert.equal(result.marginPct, -10);
});

test("17 - Return all eight categories", () => {
  assert.equal(categories.length, 8);
});

test("18 - Calculate CPU category performance", () => {
  const cpu = categories.find(
    (category) => category.category === "CPU",
  );

  assert.ok(cpu);
  assert.equal(cpu.revenue, 3200);
  assert.equal(cpu.cost, 2500);
  assert.equal(cpu.profit, 700);
  assert.equal(cpu.orderCount, 2);
  assert.equal(cpu.unitsSold, 3);
  assert.equal(cpu.revenueSharePct, 56.14);
});

test("19 - Reconcile category revenue", () => {
  const total = categories.reduce(
    (sum, category) => sum + category.revenue,
    0,
  );

  assert.equal(total, summary.revenue);
});

test("20 - Reconcile category cost", () => {
  const total = categories.reduce(
    (sum, category) => sum + category.cost,
    0,
  );

  assert.equal(total, summary.cost);
});

test("21 - Reconcile category gross profit", () => {
  const total = categories.reduce(
    (sum, category) => sum + category.profit,
    0,
  );

  assert.equal(total, summary.profit);
});

test("22 - Reconcile category revenue share", () => {
  const total = categories.reduce(
    (sum, category) =>
      sum + category.revenueSharePct,
    0,
  );

  assert.ok(Math.abs(total - 100) <= 0.05);
});

test("23 - Handle empty dataset", () => {
  const result = summarizeFinancialOrders([]);

  assert.equal(result.revenue, 0);
  assert.equal(result.cost, 0);
  assert.equal(result.profit, 0);
  assert.equal(result.marginPct, 0);
  assert.equal(result.validOrders, 0);
  assert.equal(result.unitsSold, 0);
  assert.equal(result.aov, 0);
});

test("24 - Handle zero revenue margin", () => {
  assert.equal(calculateMarginPct(0, 0), 0);
  assert.equal(calculateMarginPct(0, -100), 0);
});

test("25 - Calculate positive growth", () => {
  assert.equal(calculateGrowthPct(150, 100), 50);
});

test("26 - Calculate negative growth", () => {
  assert.equal(calculateGrowthPct(80, 100), -20);
});

test("27 - Handle zero previous value", () => {
  assert.equal(calculateGrowthPct(100, 0), null);
  assert.equal(calculateGrowthPct(0, 0), 0);
  assert.equal(calculateGrowthPct(-100, 0), null);
});

test("28 - Handle negative previous profit", () => {
  assert.equal(calculateGrowthPct(-50, -100), 50);
  assert.equal(calculateGrowthPct(-150, -100), -50);
  assert.equal(calculateGrowthPct(100, -100), 200);
});

test("29 - Count duplicate items in one order correctly", () => {
  const result = summarizeFinancialOrders([
    {
      id: "ORDER-05",
      status: "DELIVERED",
      buildId: null,
      items: [
        item("CPU", 1, 1000, 800),
        item("CPU", 2, 1000, 800),
      ],
    },
  ]);

  assert.equal(result.validOrders, 1);
  assert.equal(result.unitsSold, 3);
  assert.equal(result.revenue, 3000);
  assert.equal(result.profit, 600);
});

test("30 - Handle empty category analysis", () => {
  const result = analyzeCategoryFinancials([]);

  assert.equal(result.length, 8);

  for (const category of result) {
    assert.equal(category.revenue, 0);
    assert.equal(category.cost, 0);
    assert.equal(category.profit, 0);
    assert.equal(category.marginPct, 0);
    assert.equal(category.revenueSharePct, 0);
    assert.equal(category.orderCount, 0);
    assert.equal(category.unitsSold, 0);
  }
});

console.log("\n=== TEST SUMMARY ===");
console.log(`Total : ${passed + failed}`);
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);

if (failed > 0) {
  console.error("\nFinancial analytics tests failed.");
  process.exitCode = 1;
} else {
  console.log("\nAll financial analytics tests passed.");
}
