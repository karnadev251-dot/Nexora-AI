import { test } from "node:test";
import assert from "node:assert/strict";
import { schedule, week } from "../src/lib/srs.ts";

const now = new Date("2026-12-30T10:00:00Z");

test("remembering widens the gap, forgetting resets", () => {
  assert.deepEqual(schedule(0, true, now), { box: 1, due_at: "2027-01-01T10:00:00.000Z" });
  assert.equal(schedule(5, true, now).box, 5);
  assert.deepEqual(schedule(4, false, now), { box: 0, due_at: "2026-12-30T10:10:00.000Z" });
});
test("calendar groups overdue with today", () => {
  const r = week(["2026-12-01T00:00:00Z", "2026-12-31T10:00:00Z"], now);
  assert.deepEqual(r.slice(0, 2).map((x) => x.count), [1, 1]);
});
