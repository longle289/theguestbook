import { NextResponse } from 'next/server';
import { completeUpload, STORAGE_MODE } from '@/lib/server/storage';

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }
  const { key, single, parts, mode } = body as {
    key?: string;
    single?: boolean;
    mode?: string;
    parts?: { partNumber: number; etag?: string }[];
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
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 400 });
  }
}
