import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { getEventById } from "@/lib/server/events";
import { getBaseUrl } from "@/lib/server/baseUrl";
import PrintButton from "./PrintButton";

export const dynamic = "force-dynamic";

// Printable assets: 4 table cards per A4 sheet + one full-page welcome
// sign. Deliberately more restrained than the web treatment — heavy
// gradients look cheap on paper, so cards are white with ink type and a
// slim gradient accent rule.

type Props = { params: Promise<{ id: string }> };

function Card({ title, qrSvg }: { title: string; qrSvg: string }) {
  return (
    <div className="flex flex-col items-center justify-between rounded-xl border border-ink/15 bg-white p-6 text-center">
      <div>
        <div className="bg-gradient-brand mx-auto h-1 w-10 rounded-full" />
        <p className="mt-4 font-display text-2xl font-bold leading-tight">{title}</p>
        <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-stone">
          Leave a memory
        </p>
      </div>
      <div
        className="my-4 w-28 [&_svg]:h-auto [&_svg]:w-full"
        dangerouslySetInnerHTML={{ __html: qrSvg }}
      />
      <div className="text-[11px] leading-relaxed text-stone">
        <p className="font-semibold text-ink">
          Scan to share photos, a video or a voice message
        </p>
        <p>No app needed · takes 20 seconds</p>
      </div>
    </div>
  );
}

export default async function PrintPage({ params }: Props) {
  const { id } = await params;
  const event = await getEventById(id);
  if (!event) notFound();

  const guestUrl = `${await getBaseUrl()}/e/${event.code}`;
  const qrSvg = await QRCode.toString(guestUrl, {
    type: "svg",
    margin: 0,
    color: { dark: "#17161c", light: "#ffffff" },
  });

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10 print:max-w-none print:p-0">
      <style>{`
        @page { size: A4; margin: 12mm; }
        @media print {
          header, .no-print { display: none !important; }
          body { background: white !important; }
          .print-sheet { break-after: page; }
        }
      `}</style>

      <div className="no-print mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href={`/host/events/${event.id}`} className="text-sm text-stone hover:text-ink">
            ← Back to {event.title}
          </Link>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Printable cards
          </h1>
          <p className="mt-1 text-sm text-stone">
            Page 1: four table cards (cut along the edges). Page 2: an A4
            welcome sign. Print on thick matte stock for the premium feel.
          </p>
        </div>
        <PrintButton />
      </div>

      {/* Sheet 1: 4 table cards */}
      <section className="print-sheet grid grid-cols-2 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} title={event.title} qrSvg={qrSvg} />
        ))}
      </section>

      {/* Sheet 2: welcome sign */}
      <section className="mt-8 flex min-h-[240mm] flex-col items-center justify-center rounded-xl border border-ink/15 bg-white p-12 text-center print:mt-0 print:rounded-none print:border-0">
        <div className="bg-gradient-brand h-1.5 w-16 rounded-full" />
        <p className="mt-8 font-display text-5xl font-bold leading-tight">{event.title}</p>
        <p className="mt-3 text-sm uppercase tracking-[0.25em] text-stone">
          Our digital guestbook
        </p>
        <div
          className="my-10 w-52 [&_svg]:h-auto [&_svg]:w-full"
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
        <p className="max-w-sm font-display text-2xl font-bold leading-snug">
          Scan to leave a photo, a video, or a voice message we&apos;ll keep
          forever.
        </p>
        <p className="mt-4 text-sm text-stone">
          No app needed — it opens straight in your camera.
        </p>
      </section>
    </main>
  );
}
