import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { getEventById } from "@/lib/server/events";
import { listContributions } from "@/lib/server/contributions";
import { getBaseUrl } from "@/lib/server/baseUrl";
import CopyButton from "./CopyButton";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

const KIND_META: Record<string, { icon: string; label: string }> = {
  photo: { icon: "📷", label: "Photos" },
  video: { icon: "🎬", label: "Videos" },
  audio: { icon: "🎙️", label: "Voice messages" },
};

export default async function EventOverview({ params }: Props) {
  const { id } = await params;
  const event = await getEventById(id);
  if (!event) notFound();

  const contributions = await listContributions(event.id);
  const guestUrl = `${await getBaseUrl()}/e/${event.code}`;
  const qrSvg = await QRCode.toString(guestUrl, {
    type: "svg",
    margin: 0,
    color: { dark: "#17161c", light: "#ffffff" },
  });

  const countBy = (kind: string) =>
    contributions.filter((c) => c.kind === kind).length;

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <Link href="/host" className="text-sm text-stone hover:text-ink">
        ← All events
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight">{event.title}</h1>
          <p className="mt-1 text-sm text-stone">
            {new Date(event.eventDate + "T00:00:00").toLocaleDateString("en-AU", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}{" "}
            · Gallery reveals {event.revealLabel}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/host/events/${event.id}/gallery`}
            className="bg-gradient-brand rounded-full px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-gold/25 hover:opacity-90"
          >
            ✨ View gallery
          </Link>
          <Link
            href={`/host/events/${event.id}/print`}
            className="rounded-full border border-ink/15 bg-white px-6 py-3 text-sm font-semibold hover:border-ink/30"
          >
            🖨️ Print table cards
          </Link>
        </div>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        {/* Stats */}
        <div className="space-y-4 lg:col-span-2">
          <div className="grid grid-cols-3 gap-4">
            {(["photo", "video", "audio"] as const).map((k) => (
              <div key={k} className="rounded-3xl border border-ink/5 bg-white p-5 shadow-sm">
                <p className="text-2xl">{KIND_META[k].icon}</p>
                <p className="mt-2 font-display text-3xl font-bold">{countBy(k)}</p>
                <p className="text-xs text-stone">{KIND_META[k].label}</p>
              </div>
            ))}
          </div>

          <div className="rounded-3xl border border-ink/5 bg-white p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold">Latest memories</h2>
            {contributions.length === 0 ? (
              <p className="mt-3 text-sm text-stone">
                Nothing yet — once guests start scanning, they&apos;ll appear here.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-ink/5 text-sm">
                {contributions.slice(0, 12).map((c) => (
                  <li key={c.key} className="flex items-center gap-3 py-2.5">
                    <span>{KIND_META[c.kind]?.icon ?? "✨"}</span>
                    <span className="flex-1 font-medium">
                      {c.guestName ?? "Someone lovely"}
                    </span>
                    <span className="text-xs text-stone">
                      {new Date(c.at).toLocaleTimeString("en-AU", {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-xs text-stone">
              {event.revealMode === 'seal'
                ? '🌙 Sealed event — the gallery unlocks for everyone at the reveal.'
                : 'Open the gallery to play, hide or delete anything.'}
            </p>
          </div>
        </div>

        {/* QR panel */}
        <div className="rounded-3xl border border-ink/5 bg-white p-6 text-center shadow-sm">
          <h2 className="font-display text-lg font-bold">Your guest link</h2>
          <div
            className="mx-auto mt-4 w-40 [&_svg]:h-auto [&_svg]:w-full"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <p className="mt-4 break-all text-xs text-stone">{guestUrl}</p>
          <div className="mt-3 flex justify-center gap-2">
            <CopyButton text={guestUrl} />
            <Link
              href={`/e/${event.code}`}
              className="rounded-full border border-ink/15 bg-white px-4 py-2 text-xs font-semibold hover:border-ink/30"
            >
              Preview ↗
            </Link>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-stone">
            Guests scan this from your printed table cards. No app, no
            sign-up — it opens straight into your event.
          </p>
        </div>
      </div>
    </main>
  );
}
