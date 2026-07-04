"use client";

import { useEffect, useState } from "react";

/** Cycles through event types in the hero headline. */
export default function RotatingWord({ words }: { words: string[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % words.length), 2600);
    return () => clearInterval(t);
  }, [words.length]);

  return (
    <span key={index} className="word-in text-gradient">
      {words[index]}
    </span>
  );
}
