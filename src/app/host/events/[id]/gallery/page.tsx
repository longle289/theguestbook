import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getEventById } from '@/lib/server/events';
import { listContributions } from '@/lib/server/contributions';
import { isRevealed } from '@/lib/events';
import GalleryGrid from '@/components/gallery/GalleryGrid';
import Countdown from '@/components/gallery/Countdown';
import UnsealButton from './UnsealButton';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export default async function HostGalleryPage({ params }: Props) {
  const { id } = await params;
  const event = await getEventById(id);
  if (!event) notFound();

  // "No peeking" seal: host waits for the reveal too, unless they break it.
  const sealed = event.revealMode === 'seal' && !isRevealed(event);

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <Link href={`/host/events/${event.id}`} className="text-sm text-stone hover:text-ink">
        ← {event.title}
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl font-bold tracking-tight">Gallery</h1>
        {!sealed && (
          <a
            href={`/api/events/${event.id}/archive`}
            className="rounded-full border border-ink/15 bg-white px-5 py-2.5 text-sm font-semibold hover:border-ink/30"
          >
            ⬇️ Download everything
          </a>
        )}
      </div>

      {sealed ? (
        <div className="mt-8 rounded-[2.5rem] bg-ink p-12 text-center">
          <p className="text-4xl">🌙</p>
          <h2 className="mt-4 font-display text-3xl font-bold text-white">
            Sealed until {event.revealLabel}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-white/70">
            You chose the full surprise — the gallery unlocks for you at the
            reveal, along with everyone&apos;s memories.
          </p>
          <div className="mt-8">
            <Countdown revealAt={event.revealAt} />
          </div>
          <div className="mt-8">
            <UnsealButton eventId={event.id} />
          </div>
        </div>
      ) : (
        <div className="mt-8">
          <GalleryGrid
            initial={await listContributions(event.id, { includeHidden: true })}
            eventId={event.id}
            eventTitle={event.title}
            canModerate
          />
        </div>
      )}
    </main>
  );
}
