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
  photoLimit: 12,
  videoEnabled: true,
  audioEnabled: true,
  voicePrompt: 'Say something to Sarah & Tom',
  createdAt: '2026-07-04T00:00:00.000Z',
};

async function readStore(): Promise<EventInfo[]> {
  try {
    const raw = await readFile(STORE, 'utf8');
    return JSON.parse(raw) as EventInfo[];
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

export async function createEvent(input: {
  title: string;
  eventDate: string;
  revealLabel: string;
  voicePrompt?: string;
  photoLimit?: number;
  videoEnabled?: boolean;
  audioEnabled?: boolean;
}): Promise<EventInfo> {
  const event: EventInfo = {
    id: randomUUID(),
    // URL-safe unguessable token for the QR link
    code: randomBytes(9).toString('base64url'),
    title: input.title,
    eventDate: input.eventDate,
    revealLabel: input.revealLabel,
    photoLimit: input.photoLimit ?? 12,
    videoEnabled: input.videoEnabled ?? true,
    audioEnabled: input.audioEnabled ?? true,
    voicePrompt: input.voicePrompt || `Say something to ${input.title}`,
    createdAt: new Date().toISOString(),
  };
  const stored = await readStore();
  stored.push(event);
  await writeStore(stored);
  return event;
}
