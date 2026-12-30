import { test } from "node:test";
import assert from "node:assert/strict";
import { bottlenecks } from "../src/lib/graph.ts";

const links = [{ from: "a", to: "b" }, { from: "b", to: "c" }];

test("earliest gap blocks the most", () => {
  assert.deepEqual(bottlenecks(links, new Set()), [{ id: "a", blocks: 2 }, { id: "b", blocks: 1 }]);
  assert.deepEqual(bottlenecks(links, new Set(["a"])), [{ id: "b", blocks: 1 }]);
});
