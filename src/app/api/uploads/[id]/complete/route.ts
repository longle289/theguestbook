import { NextResponse } from 'next/server';
import { completeUpload, STORAGE_MODE } from '@/lib/server/storage';

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }
  const { key, single, parts, mode, kind, mime, size, eventId, guestName } =
    body as {
      key?: string;
      single?: boolean;
      mode?: string;
      parts?: { partNumber: number; etag?: string }[];
      kind?: string;
      mime?: string;
      size?: number;
      eventId?: string;
      guestName?: string;
    };
  if (typeof key !== 'string' || mode !== STORAGE_MODE) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  try {
    const result = await completeUpload({
      mode: STORAGE_MODE,
      uploadId: id,
      key,
      single: Boolean(single),
      parts: Array.isArray(parts) ? parts : [],
      meta: {
        eventId: typeof eventId === 'string' ? eventId.slice(0, 60) : undefined,
        guestName:
          typeof guestName === 'string' ? guestName.slice(0, 80) : undefined,
        kind: typeof kind === 'string' ? kind.slice(0, 10) : undefined,
        mime: typeof mime === 'string' ? mime.slice(0, 80) : undefined,
        size: typeof size === 'number' ? size : undefined,
      },
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 400 });
  }
}
