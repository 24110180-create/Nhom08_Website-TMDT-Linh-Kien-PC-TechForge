import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { checkRateLimit } from "../src/lib/rate-limit";

async function main() {
  // Force memory backend for local testing.
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;

  const key = `sv3-test-${randomUUID()}`;
  const options = {
    limit: 3,
    windowSeconds: 1,
  };

  let passed = 0;

  function pass(name: string) {
    passed++;
    console.log(`[PASS] ${name}`);
  }

  const first = await checkRateLimit(key, options);

  assert.equal(first.backend, "memory");
  pass("Memory backend");

  assert.equal(first.success, true);
  pass("First request allowed");

  assert.equal(first.limit, 3);
  assert.equal(first.remaining, 2);
  pass("Initial limit and remaining");

  const second = await checkRateLimit(key, options);

  assert.equal(second.success, true);
  assert.equal(second.remaining, 1);
  pass("Second request allowed");

  const third = await checkRateLimit(key, options);

  assert.equal(third.success, true);
  assert.equal(third.remaining, 0);
  pass("Third request allowed");

  const fourth = await checkRateLimit(key, options);

  assert.equal(fourth.success, false);
  assert.equal(fourth.remaining, 0);
  pass("Fourth request blocked");

  assert.ok(fourth.reset > Date.now());
  pass("Reset timestamp is valid");

  const another = await checkRateLimit(
    `${key}-another`,
    options,
  );

  assert.equal(another.success, true);
  assert.equal(another.remaining, 2);
  pass("Independent identifier");

  await new Promise((resolve) => setTimeout(resolve, 1200));

  const afterReset = await checkRateLimit(key, options);

  assert.equal(afterReset.success, true);
  assert.equal(afterReset.remaining, 2);
  pass("Request allowed after window expires");

  const defaults = await checkRateLimit(`${key}-default`);

  assert.equal(defaults.limit, 30);
  assert.equal(defaults.remaining, 29);
  pass("Default rate limit");

  console.log(`\nRate Limit tests: ${passed}/10 passed`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});