export const EXAMS = ["School", "University", "NDA", "CDS", "AFCAT", "UPSC", "SSC"] as const;

/** Only topic names and ratings reach the AI provider, never names or emails. */
export function learnerContext(exam: string, rated: { topic: string; confidence: number }[]) {
  const pick = (f: (c: number) => boolean) => rated.filter((r) => f(r.confidence)).slice(0, 5).map((r) => r.topic).join(", ");
  const weak = pick((c) => c <= 2);
  const strong = pick((c) => c >= 4);
  return [
    `The student is preparing for: ${exam}.`,
    weak && `Self-rated weak topics: ${weak}. Where relevant, slow down and check prerequisites.`,
    strong && `Self-rated strong topics: ${strong}. You may build on these.`,
    "Do not mention these notes unless asked, and do not guess a learning style.",
  ].filter(Boolean).join(" ");
}
