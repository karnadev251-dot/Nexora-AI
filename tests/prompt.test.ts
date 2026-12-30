import { test } from "node:test";
import assert from "node:assert/strict";
import { systemPrompt } from "../src/lib/ai/prompt.ts";

test("prompt follows mode and language", () => {
  assert.match(systemPrompt("Beginner", "Hindi"), /Reply in Hindi\. Assume no background/);
  assert.match(systemPrompt("Exam", "Hinglish"), /Roman script/);
});
