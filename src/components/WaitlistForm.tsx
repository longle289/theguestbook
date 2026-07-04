"use client";

import { useState } from "react";

export default function WaitlistForm({
  source = "site",
  onGradient = false,
}: {
  source?: string;
  /** Set when the form sits on the brand gradient — swaps to an ink button. */
  onGradient?: boolean;
}) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, source }),
      });
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p className="font-display text-xl font-semibold">
        🎉 You&apos;re on the list — we&apos;ll be in touch soon.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        className="flex-1 rounded-full border border-ink/10 bg-white px-5 py-3.5 text-sm shadow-sm outline-none transition-colors placeholder:text-stone/60 focus:border-gold"
      />
      <button
        type="submit"
        disabled={state === "busy"}
        className={`rounded-full px-7 py-3.5 text-sm font-semibold text-white shadow-lg transition-opacity hover:opacity-90 disabled:opacity-60 ${
          onGradient ? "bg-ink shadow-ink/30" : "bg-gradient-brand shadow-gold/25"
        }`}
      >
        {state === "busy" ? "Joining…" : "Get early access"}
      </button>
      {state === "error" && (
        <p className="text-sm text-red-600 sm:self-center">
          Something went wrong — please try again.
        </p>
      )}
    </form>
  );
}
