import assert from "node:assert/strict";
import { verifyCsrfOrigin } from "../src/lib/security";

process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";

const tests = [
  {
    name: "GET with foreign Origin",
    method: "GET",
    headers: { origin: "https://example.com" },
    expected: true,
  },
  {
    name: "POST with valid Origin",
    method: "POST",
    headers: { origin: "http://localhost:3000" },
    expected: true,
  },
  {
    name: "POST with foreign Origin",
    method: "POST",
    headers: { origin: "https://example.com" },
    expected: false,
  },
  {
    name: "PATCH with foreign Origin",
    method: "PATCH",
    headers: { origin: "https://example.com" },
    expected: false,
  },
  {
    name: "DELETE with foreign Origin",
    method: "DELETE",
    headers: { origin: "https://example.com" },
    expected: false,
  },
  {
    name: "POST with valid Referer",
    method: "POST",
    headers: { referer: "http://localhost:3000/admin/products" },
    expected: true,
  },
  {
    name: "POST with foreign Referer",
    method: "POST",
    headers: { referer: "https://example.com/page" },
    expected: false,
  },
  {
    name: "POST with malformed Origin",
    method: "POST",
    headers: { origin: "invalid-origin" },
    expected: false,
  },
  {
    name: "Foreign Origin takes priority over valid Referer",
    method: "POST",
    headers: {
      origin: "https://example.com",
      referer: "http://localhost:3000/admin/products",
    },
    expected: false,
  },
  {
    name: "POST without Origin and Referer",
    method: "POST",
    headers: {},
    expected: true,
  },
];

let passed = 0;

for (const test of tests) {
  const headers = new Headers({
    host: "localhost:3000",
  });

  for (const [key, value] of Object.entries(test.headers)) {
    if (value !== undefined) {
      headers.set(key, value);
    }
  }

  const request = new Request(
    "http://localhost:3000/api/admin/products",
    {
      method: test.method,
      headers,
    },
  );

  const result = verifyCsrfOrigin(request);

  assert.equal(result.valid, test.expected, test.name);

  passed++;
  console.log(`[PASS] ${test.name}`);
}

console.log(`\nCSRF tests: ${passed}/${tests.length} passed`);