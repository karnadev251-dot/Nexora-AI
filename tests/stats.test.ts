import { test } from "node:test";
import assert from "node:assert/strict";
import { summarise, type Session } from "../src/lib/stats.ts";

const now = new Date("2026-12-30T10:00:00Z");
const s = (topicId: string, at: string, confidence: number): Session => ({ topicId, topic: topicId, subject: "Physics", minutes: 30, confidence, at });

test("no data gives zeros", () => {
  const r = summarise([], now);
  assert.equal(r.streak, 0);
  assert.equal(r.subjects.length, 0);
});
test("streak, weak and due come from records", () => {
  const r = summarise([s("a", "2026-12-29T08:00:00Z", 2), s("b", "2026-12-28T08:00:00Z", 5)], now);
  assert.equal(r.streak, 2);
  assert.deepEqual(r.weak.map((x) => x.topicId), ["a"]);
  assert.deepEqual(r.due, []);
  assert.equal(r.subjects[0]?.confidence, 70);
});
test("revision becomes due", () => {
  assert.equal(summarise([s("a", "2026-12-27T08:00:00Z", 2)], now).due.length, 1);
});
