import { NextResponse } from 'next/server';
import { ZipArchive } from 'archiver';
import { PassThrough, Readable } from 'stream';
import { createReadStream } from 'fs';
import { getEventById } from '@/lib/server/events';
import { listContributions } from '@/lib/server/contributions';
import { getMediaSource, getMediaStream, STORAGE_MODE } from '@/lib/server/storage';

// Download-everything archive. Streams a zip of all visible media with
// guest-attributed filenames. Fine for dev / modest events; large events
// move to async export_jobs + R2-hosted zips later (BUILD_PLAN data model).

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const event = await getEventById(id);
  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const contributions = await listContributions(event.id);
  if (contributions.length === 0) {
    return NextResponse.json({ error: 'No memories yet' }, { status: 404 });
  }

  // Media is already compressed — store, don't deflate.
  const archive = new ZipArchive({ zlib: { level: 0 } });
  const out = new PassThrough();
  archive.pipe(out);

  const seen = new Map<string, number>();
  (async () => {
    for (const c of contributions) {
      const ext = c.key.split('.').pop();
      const guest = (c.guestName ?? 'guest').replace(/[^\w -]/g, '').trim() || 'guest';
      const n = (seen.get(guest + c.kind) ?? 0) + 1;
      seen.set(guest + c.kind, n);
      const name = `${c.kind}s/${guest}-${n}.${ext}`;
      try {
        if (STORAGE_MODE === 'local') {
          const source = await getMediaSource(c.key);
          if (source.mode === 'local') {
            archive.append(createReadStream(source.path), { name });
          }
        } else {
          const stream = await getMediaStream(c.key);
          if (stream) archive.append(stream as Readable, { name });
        }
      } catch {
        // skip unreadable media rather than failing the whole archive
      }
    }
    await archive.finalize();
  })().catch(() => out.destroy());

  const filename = `${event.title.replace(/[^\w -]/g, '')} - The Guestbook.zip`;
  return new Response(Readable.toWeb(out) as ReadableStream, {
    headers: {
      'content-type': 'application/zip',
      'content-disposition': `attachment; filename="${filename}"`,
    },
  });
}
