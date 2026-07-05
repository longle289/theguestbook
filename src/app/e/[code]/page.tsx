import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getEventByCode } from '@/lib/server/events';
import GuestExperience from '@/components/capture/GuestExperience';

// Guest-facing capture page — the QR code on every table points here.
// No account, no app; private per-event token in the URL.

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const event = await getEventByCode(code);
  return {
    title: event ? `${event.title} — Leave a memory` : 'Event not found',
    robots: { index: false },
  };
}

export default async function GuestEventPage({ params }: Props) {
  const { code } = await params;
  const event = await getEventByCode(code);
  if (!event) notFound();
  return <GuestExperience event={event} />;
}
