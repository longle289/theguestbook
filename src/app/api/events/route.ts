import { NextResponse } from 'next/server';
import { createEvent } from '@/lib/server/events';

// Dev-only event creation (no auth until Supabase — SETUP_STEPS.md §4).
// Refuses to run in production so an unauthenticated creator never ships.

export async function POST(req: Request) {
  if (process.env.NODE_ENV === 'production' && !process.env.ALLOW_DEV_EVENTS) {
    return NextResponse.json(
      { error: 'Event creation requires host accounts (coming with Supabase)' },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }
  const {
    title,
    eventDate,
    revealLabel,
    voicePrompt,
    photoLimit,
    videoEnabled,
    audioEnabled,
    sealUntilReveal,
  } = body as Record<string, unknown>;

  if (typeof title !== 'string' || !title.trim() || title.length > 80) {
    return NextResponse.json({ error: 'Invalid title' }, { status: 400 });
  }
  if (typeof eventDate !== 'string' || Number.isNaN(Date.parse(eventDate))) {
    return NextResponse.json({ error: 'Invalid date' }, { status: 400 });
  }
  if (typeof revealLabel !== 'string' || !revealLabel.trim() || revealLabel.length > 60) {
    return NextResponse.json({ error: 'Invalid reveal time' }, { status: 400 });
  }
  // 0 (or omitted) = unlimited photos; positive = per-guest shot counter
  const limit =
    typeof photoLimit === 'number' && photoLimit >= 0 && photoLimit <= 100
      ? Math.round(photoLimit)
      : undefined;

  const event = await createEvent({
    title: title.trim(),
    eventDate,
    revealLabel: revealLabel.trim(),
    voicePrompt:
      typeof voicePrompt === 'string' && voicePrompt.trim()
        ? voicePrompt.trim().slice(0, 120)
        : undefined,
    photoLimit: limit,
    videoEnabled: videoEnabled !== false,
    audioEnabled: audioEnabled !== false,
    sealUntilReveal: sealUntilReveal === true,
  });
  return NextResponse.json(event);
}
