"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const REVEAL_OPTIONS = [
  "7:00am tomorrow",
  "9:00am tomorrow",
  "midday tomorrow",
  "as soon as it's added",
];

export default function NewEventForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    eventDate: "",
    revealLabel: REVEAL_OPTIONS[0],
    voicePrompt: "",
    photoLimit: 12,
    videoEnabled: true,
    audioEnabled: true,
    sealUntilReveal: false,
  });

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Failed (${res.status})`);
      }
      const event = await res.json();
      router.push(`/host/events/${event.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  const inputCls =
    "w-full rounded-2xl border border-ink/10 bg-white px-4 py-3 text-sm outline-none focus:border-gold";

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label className="mb-1.5 block text-sm font-semibold">Event name</label>
        <input
          required
          maxLength={80}
          placeholder="Sarah & Tom"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          className={inputCls}
        />
        <p className="mt-1 text-xs text-stone">
          Shown to guests when they scan — usually your names.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-semibold">Event date</label>
          <input
            required
            type="date"
            value={form.eventDate}
            onChange={(e) => set("eventDate", e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-semibold">Gallery reveals</label>
          <select
            value={form.revealLabel}
            onChange={(e) => set("revealLabel", e.target.value)}
            className={inputCls}
          >
            {REVEAL_OPTIONS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-semibold">
          Voice message prompt <span className="font-normal text-stone">(optional)</span>
        </label>
        <input
          maxLength={120}
          placeholder="Say something to Sarah & Tom"
          value={form.voicePrompt}
          onChange={(e) => set("voicePrompt", e.target.value)}
          className={inputCls}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-sm font-semibold">Photo shots per guest</label>
          <input
            type="number"
            min={5}
            max={50}
            value={form.photoLimit}
            onChange={(e) => set("photoLimit", Number(e.target.value))}
            className={inputCls}
          />
        </div>
        <label className="flex items-center gap-2.5 pt-6 text-sm font-medium">
          <input
            type="checkbox"
            checked={form.videoEnabled}
            onChange={(e) => set("videoEnabled", e.target.checked)}
          />
          🎬 Video messages
        </label>
        <label className="flex items-center gap-2.5 pt-6 text-sm font-medium">
          <input
            type="checkbox"
            checked={form.audioEnabled}
            onChange={(e) => set("audioEnabled", e.target.checked)}
          />
          🎙️ Voice messages
        </label>
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-blush/50 p-4 text-sm">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={form.sealUntilReveal}
          onChange={(e) => set("sealUntilReveal", e.target.checked)}
        />
        <span>
          <span className="font-semibold">🌙 Seal it until the reveal — no peeking for us either</span>
          <span className="mt-0.5 block text-stone">
            The full surprise: you wait for the reveal along with everyone
            else. Leave off to see memories as they arrive and moderate as
            you go. You can break the seal anytime.
          </span>
        </span>
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={busy}
        className="bg-gradient-brand rounded-full px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-gold/25 hover:opacity-90 disabled:opacity-60"
      >
        {busy ? "Creating…" : "Create event →"}
      </button>
    </form>
  );
}
