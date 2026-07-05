// Storage backend for guest media uploads.
//
//  - mode "local" (default): parts land on disk under .uploads/ — dev-only,
//    lets the whole pipeline run with zero cloud credentials.
//  - mode "r2": browser uploads go DIRECT to Cloudflare R2 via presigned
//    URLs (single PUT for small files, S3 multipart for large ones). Media
//    must never proxy through the app server (Vercel 4.5MB body limit,
//    and it would double transfer costs).
//
// R2 bucket CORS must allow PUT from the app origin and expose the ETag
// header (needed to complete multipart uploads). See .env.example.

import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  UploadPartCommand,
  CreateMultipartUploadCommand,
  CompleteMultipartUploadCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { appendFile, mkdir, writeFile, readFile, readdir, rm } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

export const STORAGE_MODE: 'local' | 'r2' =
  process.env.STORAGE_MODE === 'r2' ? 'r2' : 'local';

/** 8MB parts — above S3's 5MB multipart minimum, small enough to retry cheaply. */
export const PART_SIZE = 8 * 1024 * 1024;

const UPLOADS_ROOT = path.join(process.cwd(), '.uploads');
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KEY_RE = /^(photo|video|audio)\/[0-9a-f-]{36}\.[a-z0-9]{1,5}$/i;

let client: S3Client | null = null;
function r2(): S3Client {
  if (!client) {
    client = new S3Client({
      region: 'auto',
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
      },
    });
  }
  return client;
}
const bucket = () => process.env.R2_BUCKET!;

export interface SessionInfo {
  uploadId: string;
  key: string;
  mode: 'local' | 'r2';
  partSize: number;
  single: boolean;
  url?: string;
}

function extFor(mime: string, filename: string): string {
  const fromName = path.extname(filename).slice(1).toLowerCase();
  if (/^[a-z0-9]{1,5}$/.test(fromName)) return fromName;
  const base = mime.split(';')[0];
  const map: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/heic': 'heic',
    'image/webp': 'webp',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'audio/mp4': 'm4a',
    'audio/webm': 'weba',
  };
  return map[base] ?? 'bin';
}

export async function createUploadSession(input: {
  kind: 'photo' | 'video' | 'audio';
  filename: string;
  mime: string;
  size: number;
}): Promise<SessionInfo> {
  const key = `${input.kind}/${randomUUID()}.${extFor(input.mime, input.filename)}`;
  const single = input.size <= PART_SIZE;

  if (STORAGE_MODE === 'local') {
    const uploadId = randomUUID();
    await mkdir(path.join(UPLOADS_ROOT, 'tmp', uploadId), { recursive: true });
    return { uploadId, key, mode: 'local', partSize: PART_SIZE, single };
  }

  if (single) {
    const url = await getSignedUrl(
      r2(),
      new PutObjectCommand({ Bucket: bucket(), Key: key, ContentType: input.mime }),
      { expiresIn: 3600 }
    );
    return { uploadId: randomUUID(), key, mode: 'r2', partSize: PART_SIZE, single, url };
  }

  const mp = await r2().send(
    new CreateMultipartUploadCommand({
      Bucket: bucket(),
      Key: key,
      ContentType: input.mime,
    })
  );
  return { uploadId: mp.UploadId!, key, mode: 'r2', partSize: PART_SIZE, single };
}

export async function signPartUrl(
  uploadId: string,
  key: string,
  partNumber: number
): Promise<string> {
  if (!KEY_RE.test(key)) throw new Error('Invalid key');
  return getSignedUrl(
    r2(),
    new UploadPartCommand({
      Bucket: bucket(),
      Key: key,
      UploadId: uploadId,
      PartNumber: partNumber,
    }),
    { expiresIn: 3600 }
  );
}

export async function writeLocalPart(
  uploadId: string,
  partNumber: number,
  data: Buffer
): Promise<void> {
  if (!UUID_RE.test(uploadId)) throw new Error('Invalid upload id');
  if (!Number.isInteger(partNumber) || partNumber < 1 || partNumber > 10_000) {
    throw new Error('Invalid part number');
  }
  const dir = path.join(UPLOADS_ROOT, 'tmp', uploadId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, String(partNumber).padStart(5, '0')), data);
}

/** Where gallery/consumers read media from. Local: absolute file path.
 *  R2: short-lived presigned GET URL. */
export async function getMediaSource(
  key: string
): Promise<{ mode: 'local'; path: string } | { mode: 'r2'; url: string }> {
  if (!KEY_RE.test(key)) throw new Error('Invalid key');
  if (STORAGE_MODE === 'local') {
    return { mode: 'local', path: path.join(UPLOADS_ROOT, 'media', key) };
  }
  const url = await getSignedUrl(
    r2(),
    new GetObjectCommand({ Bucket: bucket(), Key: key }),
    { expiresIn: 3600 }
  );
  return { mode: 'r2', url };
}

/** Raw object stream for archive zipping (r2 mode). */
export async function getMediaStream(key: string): Promise<NodeJS.ReadableStream | null> {
  if (!KEY_RE.test(key)) throw new Error('Invalid key');
  const res = await r2().send(
    new GetObjectCommand({ Bucket: bucket(), Key: key })
  );
  return (res.Body as NodeJS.ReadableStream) ?? null;
}

export async function deleteMedia(key: string): Promise<void> {
  if (!KEY_RE.test(key)) throw new Error('Invalid key');
  if (STORAGE_MODE === 'local') {
    await rm(path.join(UPLOADS_ROOT, 'media', key), { force: true });
    return;
  }
  await r2().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
}

export interface ContributionMeta {
  eventId?: string;
  guestName?: string;
  kind?: string;
  mime?: string;
  size?: number;
}

/** Contribution ledger on local disk — used in BOTH storage modes until
 *  the Supabase contributions table replaces it (ephemeral on serverless,
 *  fine for local dev against real R2). */
async function recordContribution(key: string, meta: ContributionMeta) {
  if (!meta.eventId) return;
  try {
    await mkdir(UPLOADS_ROOT, { recursive: true });
    await appendFile(
      path.join(UPLOADS_ROOT, 'contributions.ndjson'),
      JSON.stringify({
        eventId: meta.eventId,
        guestName: meta.guestName ?? null,
        kind: meta.kind,
        key,
        mime: meta.mime,
        size: meta.size,
        at: new Date().toISOString(),
      }) + '\n'
    );
  } catch (e) {
    // Serverless fs is read-only — never fail a guest's upload over the
    // dev ledger. The media itself is already safe in R2.
    console.warn('contribution ledger write skipped:', e);
  }
}

export async function completeUpload(input: {
  mode: 'local' | 'r2';
  uploadId: string;
  key: string;
  single: boolean;
  parts: { partNumber: number; etag?: string }[];
  meta?: ContributionMeta;
}): Promise<{ location: string }> {
  if (!KEY_RE.test(input.key)) throw new Error('Invalid key');

  if (input.mode === 'local') {
    if (!UUID_RE.test(input.uploadId)) throw new Error('Invalid upload id');
    const dir = path.join(UPLOADS_ROOT, 'tmp', input.uploadId);
    const names = (await readdir(dir)).sort();
    const buffers = await Promise.all(
      names.map((n) => readFile(path.join(dir, n)))
    );
    const dest = path.join(UPLOADS_ROOT, 'media', input.key);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, Buffer.concat(buffers));
    await rm(dir, { recursive: true, force: true });
    await recordContribution(input.key, input.meta ?? {});
    return { location: dest };
  }

  if (!input.single) {
    await r2().send(
      new CompleteMultipartUploadCommand({
        Bucket: bucket(),
        Key: input.key,
        UploadId: input.uploadId,
        MultipartUpload: {
          Parts: input.parts
            .sort((a, b) => a.partNumber - b.partNumber)
            .map((p) => ({ PartNumber: p.partNumber, ETag: p.etag })),
        },
      })
    );
  }
  await recordContribution(input.key, input.meta ?? {});
  return { location: `r2://${bucket()}/${input.key}` };
}
