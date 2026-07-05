import Link from "next/link";
import { listEvents } from "@/lib/server/events";
import { listContributions } from "@/lib/server/contributions";

export const dynamic = "force-dynamic";

export default async function HostHome() {
  const events = await listEvents();
  const counts = await Promise.all(
    events.map(async (e) => (await listContributions(e.id)).length)
  );

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Your events</h1>
          <p className="mt-1 text-sm text-stone">
            Create an event, print the cards, watch the memories arrive.
          </p>
        </div>
        <Link
          href="/host/new"
          className="bg-gradient-brand rounded-full px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-gold/25 hover:opacity-90"
        >
          + Create event
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {events.map((e, i) => (
          <Link
            key={e.id}
            href={`/host/events/${e.id}`}
            className="rounded-3xl border border-ink/5 bg-white p-6 shadow-sm transition-transform hover:-translate-y-0.5"
          >
            <div className="flex items-start justify-between">
              <h2 className="font-display text-xl font-bold">{e.title}</h2>
              {e.id === "demo-event" && (
                <span className="rounded-full bg-sage px-2.5 py-0.5 text-[11px] font-semibold text-ink/70">
                  Demo
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-stone">
              {new Date(e.eventDate + "T00:00:00").toLocaleDateString("en-AU", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
            <p className="mt-4 text-sm">
              <span className="font-display text-2xl font-bold">{counts[i]}</span>{" "}
              <span className="text-stone">
                {counts[i] === 1 ? "memory" : "memories"} collected
              </span>
            </p>
          </Link>
        ))}
      </div>
    </main>
  );
}
