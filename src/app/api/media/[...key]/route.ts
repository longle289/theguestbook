import { NextResponse } from 'next/server';
import { createReadStream } from 'fs';
import { stat } from 'fs/promises';
import { Readable } from 'stream';
import { getMediaSource } from '@/lib/server/storage';

// Media access for gallery cards. r2 mode: redirect to a short-lived
// presigned GET (media never proxies through the app). local mode:
// stream from disk. Keys are unguessable UUIDs under an unguessable
// event; real per-event authorization lands with Supabase Auth.

const MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  mp4: 'video/mp4',
  webm: 'video/webm',
  m4a: 'audio/mp4',
  weba: 'audio/webm',
};

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ key: string[] }> }
) {
  const { key: parts } = await params;
  const key = parts.join('/');
  try {
    const source = await getMediaSource(key);
    if (source.mode === 'r2') {
      return NextResponse.redirect(source.url, 302);
    }
    const info = await stat(source.path);
    const ext = key.split('.').pop() ?? '';
    const stream = Readable.toWeb(
      createReadStream(source.path)
    ) as ReadableStream;
    return new Response(stream, {
      headers: {
        'content-type': MIME[ext] ?? 'application/octet-stream',
        'content-length': String(info.size),
        'cache-control': 'private, max-age=3600',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
}
