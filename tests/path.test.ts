import { test } from "node:test";
import assert from "node:assert/strict";
import { milestone, nextSteps, type PathTopic } from "../src/lib/path.ts";

const t = (id: string, confidence: number | null = null): PathTopic => ({ id, name: id, confidence, due: false, completed: false });

test("weak first, locked last", () => {
  const r = nextSteps([t("a"), t("b"), t("c", 2)], [{ from: "a", to: "b" }]);
  assert.deepEqual(r.map((x) => x.id), ["c", "a", "b"]);
  assert.equal(r[2]?.locked, true);
});
test("milestones step in quarters", () => {
  assert.equal(milestone(1, 3), 25);
  assert.equal(milestone(3, 3), 100);
  assert.equal(milestone(0, 0), 0);
});
