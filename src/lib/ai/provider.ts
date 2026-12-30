import { env } from "@/lib/env";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

async function post(path: string, body: unknown) {
  const res = await fetch(`https://api.openai.com/v1/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.OPENAI_API_KEY}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`AI provider returned ${res.status}`);
  return res.json();
}

export async function moderate(input: string) {
  const data = await post("moderations", { model: "omni-moderation-latest", input });
  const result = data.results[0];
  const selfHarm = Object.entries(result.categories).some(([k, v]) => k.startsWith("self-harm") && v);
  return { flagged: Boolean(result.flagged), selfHarm };
}

export async function complete(messages: ChatMessage[], json = false): Promise<string> {
  const data = await post("chat/completions", { model: env.OPENAI_MODEL, messages, max_completion_tokens: 3000, ...(json ? { response_format: { type: "json_object" } } : {}) });
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("Empty AI reply");
  return text.slice(0, 12000);
}

export async function embed(input: string[]): Promise<number[][]> {
  const data = await post("embeddings", { model: "text-embedding-3-small", input });
  return data.data.map((d: { embedding: number[] }) => d.embedding);
}
