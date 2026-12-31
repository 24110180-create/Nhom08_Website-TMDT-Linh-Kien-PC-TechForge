import assert from "node:assert/strict";

import {
  analyzeBuildConversion,
  type BuildConversionEvent,
} from "../src/lib/build-conversion";

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`[PASS] ${name}`);
  } catch (error) {
    failed++;
    console.error(`[FAIL] ${name}`);
    console.error(error);
  }
}

function event(
  sessionId: string,
  eventName: string,
  minute: number,
  metadata?: Record<string, unknown>,
): BuildConversionEvent {
  return {
    sessionId,
    eventName,
    createdAt: new Date(
      Date.UTC(2026, 11, 1, 10, minute),
    ),
    metadata,
  };
}

const fullJourney = (sessionId: string) => [
  event(sessionId, "build_pc_start", 0),
  event(sessionId, "build_pc_complete", 1),
  event(sessionId, "add_to_cart", 2, {
    source: "build_pc_studio",
  }),
  event(sessionId, "begin_checkout", 3),
  event(sessionId, "purchase", 4),
];

const sampleEvents = [
  ...fullJourney("session-A"),

  event("session-B", "build_pc_start", 0),
  event("session-B", "build_pc_complete", 1),

  event("session-C", "build_pc_start", 0),

  event("session-D", "build_pc_start", 0),
  event("session-D", "build_pc_complete", 1),
  event("session-D", "add_to_cart", 2, {
    source: "build_pc_studio",
  }),

  event("session-E", "purchase", 0),
];

const result = analyzeBuildConversion(sampleEvents);

console.log("\n=== BUILD PC CONVERSION TESTS ===\n");

test("01 - Count unique started sessions", () => {
  assert.equal(result.startedSessions, 4);
});

test("02 - Count completed sessions", () => {
  assert.equal(result.completedSessions, 3);
});

test("03 - Count cart sessions", () => {
  assert.equal(result.cartSessions, 2);
});

test("04 - Count checkout sessions", () => {
  assert.equal(result.checkoutSessions, 1);
});

test("05 - Count purchase sessions", () => {
  assert.equal(result.purchaseSessions, 1);
});

test("06 - Calculate completion rate", () => {
  assert.equal(result.completionRatePct, 75);
});

test("07 - Calculate conversion rate", () => {
  assert.equal(result.conversionRatePct, 25);
});

test("08 - Calculate overall conversion", () => {
  assert.equal(result.funnel[2].conversionPct, 50);
});

test("09 - Calculate step conversion", () => {
  assert.equal(result.funnel[2].stepConversionPct, 66.67);
});

test("10 - Calculate drop-off count", () => {
  assert.equal(result.funnel[1].dropOffCount, 1);
});

test("11 - Calculate drop-off percentage", () => {
  assert.equal(result.funnel[1].dropOffPct, 25);
});

test("12 - Ignore duplicate events", () => {
  const journey = fullJourney("duplicate-session");

  const duplicateResult = analyzeBuildConversion([
    ...journey,
    ...journey,
  ]);

  assert.deepEqual(
    duplicateResult.funnel.map((step) => step.count),
    [1, 1, 1, 1, 1],
  );
});

test("13 - Reject incorrect event order", () => {
  const wrongOrder = analyzeBuildConversion([
    event("wrong-order", "build_pc_complete", 0),
    event("wrong-order", "build_pc_start", 1),
    event("wrong-order", "add_to_cart", 2),
    event("wrong-order", "begin_checkout", 3),
    event("wrong-order", "purchase", 4),
  ]);

  assert.deepEqual(
    wrongOrder.funnel.map((step) => step.count),
    [1, 0, 0, 0, 0],
  );
});

test("14 - Sort events by timestamp", () => {
  const reversed = fullJourney("reversed").reverse();

  const sortedResult = analyzeBuildConversion(reversed);

  assert.equal(sortedResult.purchaseSessions, 1);
});

test("15 - Exclude standalone purchases", () => {
  const standalone = analyzeBuildConversion([
    event("standalone", "purchase", 0),
  ]);

  assert.equal(standalone.startedSessions, 0);
  assert.equal(standalone.purchaseSessions, 0);
});

test("16 - Exclude individual product cart events", () => {
  const individual = analyzeBuildConversion([
    event("individual", "build_pc_start", 0),
    event("individual", "build_pc_complete", 1),
    event("individual", "add_to_cart", 2, {
      source: "product_detail",
    }),
    event("individual", "begin_checkout", 3),
    event("individual", "purchase", 4),
  ]);

  assert.equal(individual.cartSessions, 0);
  assert.equal(individual.purchaseSessions, 0);
});

test("17 - Support legacy events without metadata", () => {
  const legacy = analyzeBuildConversion([
    event("legacy", "build_pc_start", 0),
    event("legacy", "build_pc_complete", 1),
    event("legacy", "add_to_cart", 2),
    event("legacy", "begin_checkout", 3),
    event("legacy", "purchase", 4),
  ]);

  assert.equal(legacy.purchaseSessions, 1);
});

test("18 - Handle empty dataset", () => {
  const empty = analyzeBuildConversion([]);

  assert.equal(empty.conversionRatePct, 0);

  assert.deepEqual(
    empty.funnel.map((step) => step.count),
    [0, 0, 0, 0, 0],
  );
});

test("19 - Ignore invalid and unrelated events", () => {
  const invalid = analyzeBuildConversion([
    event("", "build_pc_start", 0),
    event("invalid", "page_view", 1),
    {
      sessionId: "invalid-date",
      eventName: "build_pc_start",
      createdAt: "invalid-date",
    },
  ]);

  assert.equal(invalid.startedSessions, 0);
});

test("20 - Funnel counts and rates remain valid", () => {
  for (let i = 0; i < result.funnel.length; i++) {
    const step = result.funnel[i];

    assert.ok(step.conversionPct >= 0);
    assert.ok(step.conversionPct <= 100);

    assert.ok(step.stepConversionPct >= 0);
    assert.ok(step.stepConversionPct <= 100);

    if (i > 0) {
      assert.ok(
        step.count <= result.funnel[i - 1].count,
      );
    }
  }
});

console.log("\n=== TEST SUMMARY ===");
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log(`Total:  ${passed + failed}`);

if (failed > 0) {
  process.exitCode = 1;
} else {
  console.log("ALL BUILD CONVERSION TESTS PASSED");
}