"use client";
import { useEffect, useRef, useState } from "react";

export function Timer({ endsAt }: { endsAt: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const id = setInterval(() => {
      const s = Math.max(0, Math.round((Date.parse(endsAt) - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) { clearInterval(id); ref.current?.closest("form")?.requestSubmit(); }
    }, 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  return <p ref={ref} className="nx-sidebar sticky top-0 rounded-lg p-3 text-center font-semibold">{left === null ? "Timer starting…" : `Time left ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}</p>;
}
