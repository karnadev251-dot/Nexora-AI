import { test } from "node:test";
import assert from "node:assert/strict";
import { learningDna } from "../src/lib/dna.ts";

const now = new Date("2026-12-30T10:00:00Z");
const s = (day: number, confidence: number) => ({ topicId: "a", topic: "Laser", subject: "Physics", minutes: 20, confidence, at: `2026-12-${day}T08:00:00Z` });

test("too little data gives no advice", () => {
  const r = learningDna([s(29, 1)], now);
  assert.equal(r.ready, false);
  assert.equal(r.advice.length, 0);
});
test("advice and trend come from records", () => {
  const r = learningDna([s(25, 4), s(26, 3), s(27, 3), s(28, 2), s(29, 2)], now);
  assert.equal(r.topics[0]?.change, -2);
  assert.equal(r.activeDays, 5);
  assert.match(r.advice[0]!.why, /2\/5/);
  assert.equal(r.strong.length, 0);
});
