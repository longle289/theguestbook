import { NextResponse } from 'next/server';
import { createUploadSession } from '@/lib/server/storage';

// Per-file caps. Per-event and per-device rate caps come with the events
// data model in Phase 2/3 — this endpoint is spike-scoped and unauthenticated.
const LIMITS: Record<string, { maxBytes: number; mimePrefix: string }> = {
  photo: { maxBytes: 25 * 1024 * 1024, mimePrefix: 'image/' },
  video: { maxBytes: 200 * 1024 * 1024, mimePrefix: 'video/' },
  audio: { maxBytes: 25 * 1024 * 1024, mimePrefix: 'audio/' },
};

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }
  const { kind, filename, mime, size } = body as Record<string, unknown>;
  const limit = typeof kind === 'string' ? LIMITS[kind] : undefined;
  if (!limit) {
    return NextResponse.json({ error: 'Invalid kind' }, { status: 400 });
  }
  if (typeof mime !== 'string' || !mime.startsWith(limit.mimePrefix)) {
    return NextResponse.json({ error: 'Invalid mime for kind' }, { status: 400 });
  }
  if (typeof size !== 'number' || size <= 0 || size > limit.maxBytes) {
    return NextResponse.json({ error: 'Invalid size' }, { status: 400 });
  }
  if (typeof filename !== 'string' || filename.length > 200) {
    return NextResponse.json({ error: 'Invalid filename' }, { status: 400 });
  }

  const session = await createUploadSession({
    kind: kind as 'photo' | 'video' | 'audio',
    filename,
    mime,
    size,
  });
  return NextResponse.json(session);
}
