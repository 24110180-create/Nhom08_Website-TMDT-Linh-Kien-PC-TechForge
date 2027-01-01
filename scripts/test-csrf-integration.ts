import assert from "node:assert/strict";
import { enforceCsrfOrigin } from "../src/lib/security";

async function main() {
  const tests = [
    {
      name: "Valid Origin",
      origin: "http://localhost:3000",
      expected: null,
    },
    {
      name: "Foreign Origin",
      origin: "https://example.com",
      expected: 403,
    },
    {
      name: "Malformed Origin",
      origin: "invalid-origin",
      expected: 403,
    },
  ];

  let passed = 0;

  for (const test of tests) {
    const request = new Request(
      "http://localhost:3000/api/admin/products",
      {
        method: "POST",
        headers: {
          host: "localhost:3000",
          origin: test.origin,
          "content-type": "application/json",
        },
        body: JSON.stringify({}),
      },
    );

    const response = await enforceCsrfOrigin(request);

    if (test.expected === null) {
      assert.equal(response, null);
    } else {
      assert.equal(response?.status, test.expected);

      const body = await response!.json();

      assert.equal(body.success, false);
      assert.equal(body.code, "FORBIDDEN");
      assert.equal(body.data == null, true);
    }

    passed++;
    console.log(`[PASS] ${test.name}`);
  }

  console.log(
    `\nCSRF integration tests: ${passed}/${tests.length} passed`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});