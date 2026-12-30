import { test } from "node:test";
import assert from "node:assert/strict";
import { depth, route } from "../src/lib/graph.ts";

const links = [{ from: "a", to: "b" }, { from: "b", to: "c" }];

test("route lists unfinished prerequisites in order", () => {
  assert.deepEqual(route("c", links, new Set()), ["a", "b", "c"]);
  assert.deepEqual(route("c", links, new Set(["a"])), ["b", "c"]);
  assert.equal(depth("c", links), 2);
});
test("cycles do not hang", () => {
  const loop = [...links, { from: "c", to: "a" }];
  assert.equal(route("c", loop, new Set()).length, 3);
  assert.ok(depth("c", loop) >= 2);
});
