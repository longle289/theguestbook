import { NextResponse } from 'next/server';
import {
  PART_SIZE,
  STORAGE_MODE,
  signPartUrl,
  writeLocalPart,
} from '@/lib/server/storage';

type Ctx = { params: Promise<{ id: string; part: string }> };

/** local mode: receive a chunk body and persist it to disk. */
export async function PUT(req: Request, { params }: Ctx) {
  if (STORAGE_MODE !== 'local') {
    return NextResponse.json(
      { error: 'Direct part upload only in local mode' },
      { status: 400 }
    );
  }
  const { id, part } = await params;
  const partNumber = Number(part);
  const data = Buffer.from(await req.arrayBuffer());
  if (data.byteLength === 0 || data.byteLength > PART_SIZE) {
    return NextResponse.json({ error: 'Invalid part size' }, { status: 400 });
  }
  try {
    await writeLocalPart(id, partNumber, data);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

/** r2 mode: return a presigned URL for the browser to PUT this part directly. */
export async function GET(req: Request, { params }: Ctx) {
  if (STORAGE_MODE !== 'r2') {
    return NextResponse.json({ error: 'Presigning only in r2 mode' }, { status: 400 });
  }
  const { id, part } = await params;
  const partNumber = Number(part);
  const key = new URL(req.url).searchParams.get('key');
  if (!key || !Number.isInteger(partNumber) || partNumber < 1) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  try {
    const url = await signPartUrl(id, key, partNumber);
    return NextResponse.json({ url });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 400 });
  }
}
