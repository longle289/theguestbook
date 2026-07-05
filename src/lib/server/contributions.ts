// Contribution reads + moderation — dev implementation over the local
// ndjson ledger (written by the upload complete route) plus a moderation
// map. Becomes the Supabase contributions table (status column) later.

import { readFile, writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { deleteMedia } from './storage';

export interface Contribution {
  eventId: string;
  guestName: string | null;
  kind: 'photo' | 'video' | 'audio';
  key: string;
  mime: string;
  size: number;
  at: string;
  /** 'visible' | 'hidden' — deleted entries are filtered out entirely */
  status: 'visible' | 'hidden';
}

const LEDGER = path.join(process.cwd(), '.uploads', 'contributions.ndjson');
const MODERATION = path.join(process.cwd(), '.uploads', 'moderation.json');

type ModerationMap = Record<string, 'hidden' | 'deleted'>;

async function readModeration(): Promise<ModerationMap> {
  try {
    return JSON.parse(await readFile(MODERATION, 'utf8')) as ModerationMap;
  } catch {
    return {};
  }
}

async function writeModeration(map: ModerationMap): Promise<void> {
  await mkdir(path.dirname(MODERATION), { recursive: true });
  await writeFile(MODERATION, JSON.stringify(map, null, 2));
}

export async function listContributions(
  eventId: string,
  opts: { includeHidden?: boolean } = {}
): Promise<Contribution[]> {
  let raw: string;
  try {
    raw = await readFile(LEDGER, 'utf8');
  } catch {
    return [];
  }
  const moderation = await readModeration();
  return raw
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Omit<Contribution, 'status'>)
    .filter((c) => c.eventId === eventId)
    .filter((c) => moderation[c.key] !== 'deleted')
    .map((c) => ({
      ...c,
      status: moderation[c.key] === 'hidden' ? ('hidden' as const) : ('visible' as const),
    }))
    .filter((c) => opts.includeHidden || c.status === 'visible')
    .sort((a, b) => b.at.localeCompare(a.at));
}

export async function moderateContribution(
  eventId: string,
  key: string,
  action: 'hide' | 'unhide' | 'delete'
): Promise<boolean> {
  const all = await listContributions(eventId, { includeHidden: true });
  if (!all.some((c) => c.key === key)) return false;
  const map = await readModeration();
  if (action === 'hide') map[key] = 'hidden';
  if (action === 'unhide') delete map[key];
  if (action === 'delete') {
    map[key] = 'deleted';
    await deleteMedia(key).catch(() => {}); // best-effort media removal
  }
  await writeModeration(map);
  return true;
}
