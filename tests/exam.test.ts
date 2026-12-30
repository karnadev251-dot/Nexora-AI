import { test } from "node:test";
import assert from "node:assert/strict";
import { topicAccuracy } from "../src/lib/exam.ts";

const r = (topic: string, chosen: number | null) => ({ topic, chosen, answer: 1, prompt: "", options: [], explanation: "" });

test("accuracy is grouped, weakest first", () => {
  const a = topicAccuracy([r("Laser", 1), r("Tenses", null), r("Laser", 0)]);
  assert.deepEqual(a.map((x) => [x.topic, x.percent]), [["Tenses", 0], ["Laser", 50]]);
});
