"use client";

import { useState } from "react";

export default function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="rounded-full border border-ink/15 bg-white px-4 py-2 text-xs font-semibold hover:border-ink/30"
    >
      {copied ? "Copied ✓" : "Copy link"}
    </button>
  );
}
