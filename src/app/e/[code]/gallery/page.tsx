import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getEventByCode } from '@/lib/server/events';
import { listContributions } from '@/lib/server/contributions';
import { isRevealed } from '@/lib/events';
import GalleryGrid from '@/components/gallery/GalleryGrid';
import Countdown from '@/components/gallery/Countdown';

export const dynamic = 'force-dynamic';

// Guest-facing gallery: sealed with a countdown until the reveal moment,
// then the full guestbook. Reached from the capture page once revealed.

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const event = await getEventByCode(code);
  return {
    title: event ? `${event.title} — The gallery` : 'Event not found',
    robots: { index: false },
  };
}

export default async function GuestGalleryPage({ params }: Props) {
  const { code } = await params;
  const event = await getEventByCode(code);
  if (!event) notFound();

  if (!isRevealed(event)) {
    const count = (await listContributions(event.id)).length;
    return (
      <main className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col items-center justify-center px-5 py-10 text-center">
        <div className="rounded-[2.5rem] bg-ink p-10">
          <p className="text-4xl">🌙</p>
          <h1 className="mt-4 font-display text-3xl font-bold text-white">
            {event.title}&apos;s guestbook is still sealed
          </h1>
          <p className="mt-2 text-white/70">
            {count > 0
              ? `${count} ${count === 1 ? 'memory is' : 'memories are'} waiting inside.`
              : 'Memories are gathering inside.'}{' '}
            Everything reveals {event.revealLabel}.
          </p>
          <div className="mt-8">
            <Countdown revealAt={event.revealAt} />
          </div>
        </div>
      </main>
    );
  }

  const contributions = await listContributions(event.id);
  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <header className="text-center">
        <span className="bg-gradient-brand mx-auto block h-8 w-8 rounded-full" />
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight">
          {event.title}
        </h1>
        <p className="mt-1 text-sm text-stone">
          {contributions.length}{' '}
          {contributions.length === 1 ? 'memory' : 'memories'} from the people
          who were there ✨
        </p>
      </header>
      <div className="mt-8">
        <GalleryGrid
          initial={contributions}
          eventId={event.id}
          eventTitle={event.title}
        />
      </div>
    </main>
  );
}
