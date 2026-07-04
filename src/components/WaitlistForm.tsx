"use client";

import { useState } from "react";

export default function WaitlistForm({ source = "site" }: { source?: string }) {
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
      <p className="font-display text-xl italic text-ink">
        You&apos;re on the list — we&apos;ll be in touch soon. ✳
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
        className="flex-1 rounded-full border border-ink/15 bg-white px-5 py-3 text-sm outline-none transition-colors placeholder:text-stone/70 focus:border-gold"
      />
      <button
        type="submit"
        disabled={state === "busy"}
        className="rounded-full bg-gold px-7 py-3 text-sm font-medium text-bone transition-colors hover:bg-gold/90 disabled:opacity-60"
      >
        {state === "busy" ? "Joining…" : "Get early access"}
      </button>
      {state === "error" && (
        <p className="text-sm text-red-700 sm:self-center">
          Something went wrong — please try again.
        </p>
      )}
    </form>
  );
}
