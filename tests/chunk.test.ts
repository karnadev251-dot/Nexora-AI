import { test } from "node:test";
import assert from "node:assert/strict";
import { chunkPages } from "../src/lib/chunk.ts";

test("chunks keep page numbers and size limit", () => {
  const r = chunkPages(["one two three", "", "abcdefghijkl"], 8);
  assert.deepEqual(r.map((c) => c.content), ["one two", "three", "abcdefgh", "ijkl"]);
  assert.deepEqual(r.map((c) => c.page), [1, 1, 3, 3]);
});
