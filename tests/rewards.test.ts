import { test } from "node:test";
import assert from "node:assert/strict";
import { rewards } from "../src/lib/rewards.ts";

const now = new Date("2026-12-30T10:00:00Z"); // a Wednesday

test("XP is capped per day and the week starts Monday", () => {
  const r = rewards({ sessions: [{ minutes: 500, at: "2026-12-30T05:00:00Z" }, { minutes: 20, at: "2026-12-27T05:00:00Z" }], reviews: [], tests: [] }, { daily_minutes: 30, weekly_days: 1 }, now);
  assert.equal(r.xp, 110);
  assert.equal(r.weekDays, 1);
  assert.equal(r.dailyDone, true);
  assert.equal(r.badges[0]?.earned, true);
});
