import { test } from "node:test";
import assert from "node:assert/strict";
import { buildContext } from "../src/lib/ai/context.ts";

test("context is capped and lists pages", () => {
  const r = buildContext([{ page: 2, content: "aaaa" }, { page: 1, content: "bbbb" }, { page: 3, content: "c".repeat(50) }], 40);
  assert.deepEqual(r.pages, [1, 2]);
  assert.equal(r.truncated, true);
});
