// Contribution reads — dev implementation over the local ndjson ledger
// written by the upload complete route. Becomes the Supabase contributions
// table in the full host flow.

import { readFile } from 'fs/promises';
import path from 'path';

export interface Contribution {
  eventId: string;
  guestName: string | null;
  kind: 'photo' | 'video' | 'audio';
  key: string;
  mime: string;
  size: number;
  at: string;
}

const LEDGER = path.join(process.cwd(), '.uploads', 'contributions.ndjson');

export async function listContributions(eventId: string): Promise<Contribution[]> {
  try {
    const raw = await readFile(LEDGER, 'utf8');
    return raw
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as Contribution)
      .filter((c) => c.eventId === eventId)
      .sort((a, b) => b.at.localeCompare(a.at));
  } catch {
    return [];
  }
}
