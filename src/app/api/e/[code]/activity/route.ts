import { NextResponse } from 'next/server';
import { getEventByCode } from '@/lib/server/events';
import { listContributions } from '@/lib/server/contributions';

// Guest-safe activity summary: counts and first names ONLY — never media.
// The gallery stays sealed until the reveal; this just makes the guestbook
// feel alive ("23 memories so far"). Keyed by the unguessable event code.

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const event = await getEventByCode(code);
  if (!event) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const contributions = await listContributions(event.id);
  const firstNames: string[] = [];
  for (const c of contributions) {
    const first = c.guestName?.trim().split(/\s+/)[0];
    if (first && !firstNames.includes(first)) firstNames.push(first);
    if (firstNames.length >= 6) break;
  }
  return NextResponse.json({
    count: contributions.length,
    names: firstNames,
    kinds: {
      photo: contributions.filter((c) => c.kind === 'photo').length,
      video: contributions.filter((c) => c.kind === 'video').length,
      audio: contributions.filter((c) => c.kind === 'audio').length,
    },
  });
}
