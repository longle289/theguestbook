// Event store — dev implementation on local JSON until Supabase is
// configured (SETUP_STEPS.md §4), at which point these become queries
// against the events table. No host auth yet either: the /host area is
// dev-only until Supabase Auth lands.

import { mkdir, readFile, writeFile } from 'fs/promises';
import path from 'path';
import { randomBytes, randomUUID } from 'crypto';
import type { EventInfo } from '@/lib/events';

const STORE = path.join(process.cwd(), '.uploads', 'events.json');

const DEMO_EVENT: EventInfo = {
  id: 'demo-event',
  code: 'demo',
  title: 'Sarah & Tom',
  eventDate: '2026-10-17',
  revealLabel: '7:00am tomorrow',
  // In the past so the demo gallery is open for testing.
  revealAt: '2026-07-01T07:00:00.000Z',
  revealMode: 'peek',
  photoLimit: 0, // 0 = unlimited

  videoEnabled: true,
  audioEnabled: true,
  voicePrompt: 'Say something to Sarah & Tom',
  createdAt: '2026-07-04T00:00:00.000Z',
};

/** eventDate + reveal option → concrete reveal moment (server local time). */
function computeRevealAt(
  eventDate: string,
  revealLabel: string,
  createdAt: Date
): string {
  const next = new Date(eventDate + 'T00:00:00');
  next.setDate(next.getDate() + 1);
  switch (revealLabel) {
    case '7:00am tomorrow':
      next.setHours(7, 0, 0, 0);
      return next.toISOString();
    case '9:00am tomorrow':
      next.setHours(9, 0, 0, 0);
      return next.toISOString();
    case 'midday tomorrow':
      next.setHours(12, 0, 0, 0);
      return next.toISOString();
    default: // "as soon as it's added"
      return createdAt.toISOString();
  }
}

function withDefaults(e: Partial<EventInfo> & EventInfo): EventInfo {
  return {
    ...e,
    revealAt:
      e.revealAt ??
      computeRevealAt(e.eventDate, e.revealLabel, new Date(e.createdAt ?? 0)),
    revealMode: e.revealMode ?? 'peek',
  };
}

async function readStore(): Promise<EventInfo[]> {
  try {
    const raw = await readFile(STORE, 'utf8');
    return (JSON.parse(raw) as EventInfo[]).map(withDefaults);
  } catch {
    return [];
  }
}

async function writeStore(events: EventInfo[]): Promise<void> {
  await mkdir(path.dirname(STORE), { recursive: true });
  await writeFile(STORE, JSON.stringify(events, null, 2));
}

export async function listEvents(): Promise<EventInfo[]> {
  const stored = await readStore();
  return [DEMO_EVENT, ...stored].sort((a, b) =>
    (b.createdAt ?? '').localeCompare(a.createdAt ?? '')
  );
}

export async function getEventByCode(code: string): Promise<EventInfo | null> {
  return (await listEvents()).find((e) => e.code === code) ?? null;
}

export async function getEventById(id: string): Promise<EventInfo | null> {
  return (await listEvents()).find((e) => e.id === id) ?? null;
}

export async function updateEvent(
  id: string,
  patch: Partial<Pick<EventInfo, 'revealMode' | 'revealAt' | 'revealLabel'>>
): Promise<EventInfo | null> {
  const stored = await readStore();
  const idx = stored.findIndex((e) => e.id === id);
  if (idx === -1) return null; // demo event is immutable
  stored[idx] = { ...stored[idx], ...patch };
  await writeStore(stored);
  return stored[idx];
}

export async function createEvent(input: {
  title: string;
  eventDate: string;
  revealLabel: string;
  sealUntilReveal?: boolean;
  voicePrompt?: string;
  photoLimit?: number;
  videoEnabled?: boolean;
  audioEnabled?: boolean;
}): Promise<EventInfo> {
  const now = new Date();
  const event: EventInfo = {
    id: randomUUID(),
    // URL-safe unguessable token for the QR link
    code: randomBytes(9).toString('base64url'),
    title: input.title,
    eventDate: input.eventDate,
    revealLabel: input.revealLabel,
    revealAt: computeRevealAt(input.eventDate, input.revealLabel, now),
    revealMode: input.sealUntilReveal ? 'seal' : 'peek',
    photoLimit: input.photoLimit ?? 0, // 0 = unlimited
    videoEnabled: input.videoEnabled ?? true,
    audioEnabled: input.audioEnabled ?? true,
    voicePrompt: input.voicePrompt || `Say something to ${input.title}`,
    createdAt: now.toISOString(),
  };
  const stored = await readStore();
  stored.push(event);
  await writeStore(stored);
  return event;
}
