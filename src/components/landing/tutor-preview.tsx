"use client";
import { useState } from "react";

const samples = {
  English: "A force changes how an object moves. Push a stationary cart harder and it speeds up faster: F = m × a.",
  Hinglish: "Force kisi object ki motion badalta hai. Cart ko zyada zor se push karoge to woh jaldi speed pakdega: F = m × a.",
  Hindi: "बल किसी वस्तु की गति को बदलता है। गाड़ी को ज़ोर से धक्का देंगे तो उसकी चाल तेज़ी से बढ़ेगी: F = m × a।",
};
type Lang = keyof typeof samples;

export function TutorPreview() {
  const [lang, setLang] = useState<Lang>("English");
  return (
    <div className="nx-card p-5 text-left text-[var(--nx-charcoal)]">
      <p className="font-semibold">What does force do?</p>
      <p className="mt-3 min-h-24 rounded-[var(--nx-radius-md)] bg-[var(--nx-mint)] p-3" aria-live="polite">{samples[lang]}</p>
      <div className="mt-3 flex gap-2" role="group" aria-label="Explanation language">
        {(Object.keys(samples) as Lang[]).map((l) => (
          <button key={l} type="button" aria-pressed={l === lang} onClick={() => setLang(l)}
            className={`min-h-11 flex-1 rounded-[var(--nx-radius-sm)] border border-[var(--nx-sage)] ${l === lang ? "bg-[var(--nx-forest)] text-white" : ""}`}>{l}</button>
        ))}
      </div>
      <p className="mt-2 text-sm">Sample preview, not a live AI answer.</p>
    </div>
  );
}
