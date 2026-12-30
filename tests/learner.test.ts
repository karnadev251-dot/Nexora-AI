import { test } from "node:test";
import assert from "node:assert/strict";
import { learnerContext } from "../src/lib/ai/learner.ts";

test("context uses only recorded ratings", () => {
  const r = learnerContext("NDA", [{ topic: "Laser", confidence: 1 }, { topic: "Tenses", confidence: 3 }]);
  assert.match(r, /NDA/);
  assert.match(r, /weak topics: Laser/);
  assert.doesNotMatch(r, /Tenses|strong topics/);
});
