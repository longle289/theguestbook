'use client';

// The guest capture flow — what opens when a guest scans the event QR code.
// Mobile-first, no account, three taps to leave a memory. Uploads ride the
// offline-resilient queue (IndexedDB + retry), so a captured memory is never
// lost to venue dead spots — guests just need to keep the tab open until
// the status strip says everything is saved.

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { EventInfo } from '@/lib/events';
import { uploadQueue } from '@/lib/upload/uploader';
import { useUploadQueue } from '@/lib/upload/useUploadQueue';
import { useRecorder } from '@/lib/capture/useRecorder';
import { extForMime } from '@/lib/upload/mime';

type View = 'home' | 'video' | 'voice' | 'photo';

const VIDEO_MAX_S = 15;
const VOICE_MAX_S = 60;

/* ---------- photo filters & occasion frame ---------------------------- */

const FILTERS = [
  { key: 'original', label: 'Original', css: '' },
  { key: 'warm', label: 'Warm', css: 'sepia(0.22) saturate(1.15) contrast(1.05)' },
  { key: 'mono', label: 'B&W', css: 'grayscale(1) contrast(1.08)' },
  { key: 'matte', label: 'Matte', css: 'brightness(1.05) contrast(0.94) saturate(0.85)' },
] as const;
type FilterKey = (typeof FILTERS)[number]['key'];

/** canvas ctx.filter isn't supported everywhere (older iOS Safari) —
 *  hide the filter row rather than bake something we can't render. */
function supportsCanvasFilter(): boolean {
  if (typeof document === 'undefined') return false;
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return false;
  ctx.filter = 'grayscale(1)';
  return ctx.filter !== 'none';
}

/** Bake filter + occasion frame into a JPEG. EXIF orientation is applied
 *  by createImageBitmap; output loses EXIF, which is fine for guestbook
 *  display copies. */
async function bakePhoto(
  file: Blob,
  cssFilter: string,
  frameText: string | null
): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const canvas = document.createElement('canvas');
  canvas.width = bmp.width;
  canvas.height = bmp.height;
  const ctx = canvas.getContext('2d')!;
  if (cssFilter) ctx.filter = cssFilter;
  ctx.drawImage(bmp, 0, 0);
  ctx.filter = 'none';
  bmp.close();
  if (frameText) {
    const pad = Math.round(canvas.width * 0.04);
    const size = Math.max(22, Math.round(canvas.width * 0.036));
    ctx.font = `600 ${size}px Georgia, 'Times New Roman', serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = size * 0.4;
    ctx.shadowOffsetY = 1;
    ctx.textBaseline = 'bottom';
    ctx.fillText(frameText, pad, canvas.height - pad);
  }
  const blob = await new Promise<Blob | null>((r) =>
    canvas.toBlob(r, 'image/jpeg', 0.9)
  );
  if (!blob) throw new Error('Could not process photo');
  return blob;
}

/** Tiny JPEG data-URL for the "your memories" strip. Best-effort — some
 *  formats (HEIC on non-Safari) won't decode; we just skip the thumb. */
async function makeThumb(file: Blob): Promise<string | undefined> {
  try {
    const bitmap = await createImageBitmap(file);
    const max = 144;
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL('image/jpeg', 0.7);
  } catch {
    return undefined;
  }
}

/* ---------- shared bits ---------------------------------------------- */

function EventHeader({ event }: { event: EventInfo }) {
  const date = new Date(event.eventDate + 'T00:00:00');
  const dateLabel = date.toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return (
    <header className="text-center">
      <span className="bg-gradient-brand mx-auto block h-8 w-8 rounded-full" />
      <h1 className="mt-4 font-display text-4xl font-bold tracking-tight">
        {event.title}
      </h1>
      <p className="mt-1 text-sm text-stone">{dateLabel}</p>
      <span className="mt-3 inline-block rounded-full bg-blush px-4 py-1.5 text-xs font-semibold text-gold">
        🌙 Gallery reveals {event.revealLabel}
      </span>
    </header>
  );
}

function UploadStrip({ eventId }: { eventId: string }) {
  const items = useUploadQueue().filter((i) => i.eventId === eventId);
  const pending = items.filter(
    (i) => i.status === 'queued' || i.status === 'uploading'
  );
  const done = items.filter((i) => i.status === 'done');
  if (items.length === 0) return null;
  return (
    <div
      className={`rounded-2xl px-4 py-3 text-sm font-medium ${
        pending.length > 0 ? 'bg-sage text-ink' : 'bg-blush text-gold'
      }`}
    >
      {pending.length > 0 ? (
        <>
          ⏳ Saving {pending.length}{' '}
          {pending.length === 1 ? 'memory' : 'memories'}… keep this page open.
          Bad signal? We&apos;ll finish when you&apos;re back in range.
        </>
      ) : (
        <>✨ All {done.length} of your memories are saved.</>
      )}
    </div>
  );
}

/* ---------- your memories + guestbook activity ------------------------ */

function MyMemories({ eventId }: { eventId: string }) {
  const items = useUploadQueue().filter((i) => i.eventId === eventId);
  if (items.length === 0) return null;
  const icon: Record<string, string> = { photo: '📷', video: '🎬', audio: '🎙️' };
  return (
    <div className="rounded-3xl border border-ink/5 bg-white p-4 shadow-sm">
      <p className="text-sm font-semibold">Your memories ({items.length})</p>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {items.map((i) => (
          <div
            key={i.id}
            className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-blush"
            title={`${i.kind} — ${i.status}`}
          >
            {i.thumb ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={i.thumb} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-xl">
                {icon[i.kind]}
              </span>
            )}
            <span
              className={`absolute bottom-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full text-[9px] text-white ${
                i.status === 'done'
                  ? 'bg-green-500'
                  : i.status === 'error'
                    ? 'bg-red-500'
                    : 'bg-stone'
              }`}
            >
              {i.status === 'done' ? '✓' : i.status === 'error' ? '!' : '…'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

interface Activity {
  count: number;
  names: string[];
}

function ActivityCard({
  code,
  revealLabel,
  doneCount,
}: {
  code: string;
  revealLabel: string;
  doneCount: number;
}) {
  const [activity, setActivity] = useState<Activity | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/e/${encodeURIComponent(code)}/activity`)
      .then((r) => (r.ok ? r.json() : null))
      .then((a) => {
        if (!cancelled && a) setActivity(a);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [code, doneCount]);

  if (!activity || activity.count === 0) return null;
  const others =
    activity.names.length > 0
      ? activity.names.slice(0, 3).join(', ') +
        (activity.count > 3 ? ` +${activity.count - 3} more` : '')
      : 'the first few guests';
  return (
    <div className="rounded-3xl bg-ink p-5 text-white">
      <p className="font-display text-lg font-bold">
        ✨ {activity.count} {activity.count === 1 ? 'memory' : 'memories'} in the
        guestbook so far
      </p>
      <p className="mt-1 text-sm text-white/70">
        From {others} — everything is sealed until{' '}
        <span className="text-gradient font-semibold">{revealLabel}</span> 🌙
      </p>
    </div>
  );
}

/* ---------- name gate ------------------------------------------------- */

function NameGate({
  event,
  onDone,
}: {
  event: EventInfo;
  onDone: (name: string) => void;
}) {
  const [name, setName] = useState('');
  return (
    <div className="rounded-3xl border border-ink/5 bg-white p-6 shadow-sm">
      <h2 className="font-display text-xl font-bold">Who&apos;s leaving this memory?</h2>
      <p className="mt-1 text-sm text-stone">
        So {event.title} know exactly who to thank.
      </p>
      <form
        className="mt-4 flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onDone(name.trim());
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          required
          maxLength={80}
          className="rounded-full border border-ink/10 bg-bone px-5 py-3.5 text-sm outline-none focus:border-gold"
        />
        <button
          type="submit"
          className="bg-gradient-brand rounded-full px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-gold/25 hover:opacity-90"
        >
          Let&apos;s go →
        </button>
      </form>
    </div>
  );
}

/* ---------- capture views --------------------------------------------- */

function VideoView({
  event,
  guestName,
  onBack,
}: {
  event: EventInfo;
  guestName: string;
  onBack: () => void;
}) {
  const r = useRecorder('video', VIDEO_MAX_S);
  const liveRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (r.stream && liveRef.current) {
      liveRef.current.srcObject = r.stream;
      liveRef.current.play().catch(() => {});
    }
  }, [r.stream]);

  useEffect(() => {
    r.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function save() {
    const blob = r.blob.current;
    if (!blob) return;
    uploadQueue.enqueue(
      blob,
      'video',
      `video-${Date.now()}.${extForMime(blob.type)}`,
      { eventId: event.id, guestName }
    );
    onBack();
  }

  return (
    <div className="rounded-3xl border border-ink/5 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold">🎬 Capture a special moment</h2>
        <button onClick={onBack} className="text-sm font-medium text-stone hover:text-ink">
          ← Back
        </button>
      </div>
      <div className="mt-4 space-y-3">
        {(r.stage === 'live' || r.stage === 'recording') && (
          <>
            <div className="relative">
              <video
                ref={liveRef}
                muted
                playsInline
                className={`aspect-[3/4] w-full rounded-2xl bg-ink object-cover ${
                  r.facing === 'user' ? '-scale-x-100' : ''
                }`}
              />
              {r.stage === 'live' && (
                <button
                  onClick={r.flip}
                  aria-label="Switch camera"
                  className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-lg shadow-md"
                >
                  🔄
                </button>
              )}
            </div>
            {r.stage === 'live' ? (
              <button
                onClick={r.record}
                className="bg-gradient-brand w-full rounded-full py-3.5 text-sm font-semibold text-white shadow-lg shadow-gold/25"
              >
                ● Start recording
              </button>
            ) : (
              <button
                onClick={r.stop}
                className="w-full rounded-full bg-ink py-3.5 text-sm font-semibold text-white"
              >
                ■ Stop ({VIDEO_MAX_S - r.seconds}s left)
              </button>
            )}
          </>
        )}
        {r.stage === 'preview' && r.previewUrl && (
          <>
            {/* Keepsake frame — presentation only, the video file is never
                re-encoded. The gallery renders the same card. */}
            <div className="rounded-2xl border border-ink/10 bg-bone p-3 shadow-sm">
              <video
                src={r.previewUrl}
                controls
                playsInline
                className="aspect-[3/4] w-full rounded-xl bg-ink object-cover"
              />
              <div className="flex items-center justify-between px-1 pb-1 pt-3">
                <div>
                  <p className="font-display text-sm font-bold">{guestName}</p>
                  <p className="text-[11px] text-stone">
                    A special moment · {event.title}
                  </p>
                </div>
                <span className="bg-gradient-brand h-1 w-8 rounded-full" />
              </div>
            </div>
            <p className="text-center text-xs text-stone">
              This is how it&apos;ll appear in the guestbook
            </p>
            <div className="flex gap-3">
              <button
                onClick={save}
                className="bg-gradient-brand flex-1 rounded-full py-3.5 text-sm font-semibold text-white shadow-lg shadow-gold/25"
              >
                Add to guestbook ✨
              </button>
              <button
                onClick={() => {
                  r.reset();
                  r.start();
                }}
                className="rounded-full border border-ink/15 px-6 py-3.5 text-sm font-semibold"
              >
                Retake
              </button>
            </div>
          </>
        )}
        {r.error && <p className="text-sm text-red-600">{r.error}</p>}
      </div>
    </div>
  );
}

function VoiceView({
  event,
  guestName,
  onBack,
}: {
  event: EventInfo;
  guestName: string;
  onBack: () => void;
}) {
  const r = useRecorder('audio', VOICE_MAX_S);

  function save() {
    const blob = r.blob.current;
    if (!blob) return;
    uploadQueue.enqueue(
      blob,
      'audio',
      `voice-${Date.now()}.${extForMime(blob.type)}`,
      { eventId: event.id, guestName }
    );
    onBack();
  }

  return (
    <div className="rounded-3xl border border-ink/5 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold">🎙️ Voice message</h2>
        <button onClick={onBack} className="text-sm font-medium text-stone hover:text-ink">
          ← Back
        </button>
      </div>
      <p className="mt-1 text-sm text-stone">&ldquo;{event.voicePrompt}&rdquo;</p>
      <div className="mt-5 space-y-4">
        {r.stage === 'idle' && (
          <button
            onClick={r.start}
            className="bg-gradient-brand w-full rounded-full py-4 text-sm font-semibold text-white shadow-lg shadow-gold/25"
          >
            ● Tap to record (up to {VOICE_MAX_S}s)
          </button>
        )}
        {r.stage === 'recording' && (
          <div className="flex flex-col items-center gap-4 py-2">
            <span className="bg-gradient-brand flex h-20 w-20 animate-pulse items-center justify-center rounded-full text-3xl">
              🎙️
            </span>
            <p className="font-display text-2xl font-bold tabular-nums">
              {r.seconds}s <span className="text-sm font-medium text-stone">/ {VOICE_MAX_S}s</span>
            </p>
            <button
              onClick={r.stop}
              className="w-full rounded-full bg-ink py-3.5 text-sm font-semibold text-white"
            >
              ■ Finish message
            </button>
          </div>
        )}
        {r.stage === 'preview' && r.previewUrl && (
          <>
            <audio src={r.previewUrl} controls className="w-full" />
            <div className="flex gap-3">
              <button
                onClick={save}
                className="bg-gradient-brand flex-1 rounded-full py-3.5 text-sm font-semibold text-white shadow-lg shadow-gold/25"
              >
                Add to guestbook ✨
              </button>
              <button
                onClick={() => r.reset()}
                className="rounded-full border border-ink/15 px-6 py-3.5 text-sm font-semibold"
              >
                Re-record
              </button>
            </div>
          </>
        )}
        {r.error && <p className="text-sm text-red-600">{r.error}</p>}
      </div>
    </div>
  );
}

/* ---------- main ------------------------------------------------------- */

const noopSubscribe = () => () => {};

export default function GuestExperience({ event }: { event: EventInfo }) {
  const nameKey = `gb-name`;
  const shotsKey = `gb-shots-${event.id}`;

  // False during SSR/hydration render, true after mount — lets state
  // initialise straight from localStorage without a hydration mismatch.
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  // Clock read via external-store snapshot (render-pure); false during SSR.
  const revealed = useSyncExternalStore(
    noopSubscribe,
    () => Date.now() >= new Date(event.revealAt).getTime(),
    () => false
  );
  const [guestName, setGuestName] = useState<string | null>(() =>
    typeof window === 'undefined' ? null : localStorage.getItem(nameKey)
  );
  const [view, setView] = useState<View>('home');
  const [shotsLeft, setShotsLeft] = useState<number>(() => {
    if (typeof window === 'undefined') return event.photoLimit;
    const stored = localStorage.getItem(shotsKey);
    return stored !== null ? Number(stored) : event.photoLimit;
  });
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [pendingPhoto, setPendingPhoto] = useState<File | null>(null);
  const [pendingPhotoUrl, setPendingPhotoUrl] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKey>('original');
  const [frameOn, setFrameOn] = useState(true);
  const [saving, setSaving] = useState(false);
  const canFilter = useMemo(() => supportsCanvasFilter(), []);
  const frameText = `${event.title} · ${new Date(
    event.eventDate + 'T00:00:00'
  ).toLocaleDateString('en-AU', { day: '2-digit', month: '2-digit', year: 'numeric' })}`;
  const doneCount = useUploadQueue().filter(
    (i) => i.eventId === event.id && i.status === 'done'
  ).length;

  useEffect(() => {
    uploadQueue.init();
  }, []);

  function saveName(name: string) {
    localStorage.setItem(nameKey, name);
    setGuestName(name);
  }

  function onPhotoPicked(files: FileList | null) {
    const file = files?.[0];
    if (!file || !guestName) return;
    setPendingPhoto(file);
    setPendingPhotoUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(file);
    });
    setView('photo');
  }

  function discardPendingPhoto() {
    if (pendingPhotoUrl) URL.revokeObjectURL(pendingPhotoUrl);
    setPendingPhoto(null);
    setPendingPhotoUrl(null);
    setView('home');
  }

  async function confirmPendingPhoto() {
    if (!pendingPhoto || !guestName || shotsLeft <= 0 || saving) return;
    setSaving(true);
    try {
      const css = FILTERS.find((f) => f.key === filter)?.css ?? '';
      const wantsBake = (css !== '' && canFilter) || frameOn;
      let payload: Blob = pendingPhoto;
      let filename = pendingPhoto.name || `photo-${Date.now()}.jpg`;
      if (wantsBake) {
        try {
          payload = await bakePhoto(
            pendingPhoto,
            canFilter ? css : '',
            frameOn ? frameText : null
          );
          filename = `photo-${Date.now()}.jpg`;
        } catch {
          payload = pendingPhoto; // undecodable (e.g. HEIC) — send original
        }
      }
      const thumb = await makeThumb(payload);
      await uploadQueue.enqueue(payload, 'photo', filename, {
        eventId: event.id,
        guestName,
        thumb,
      });
      const left = shotsLeft - 1;
      localStorage.setItem(shotsKey, String(left));
      setShotsLeft(left);
      discardPendingPhoto();
    } finally {
      setSaving(false);
    }
  }

  if (!hydrated) {
    return <main className="mx-auto max-w-md px-5 py-10" />;
  }

  return (
    <main className="mx-auto max-w-md space-y-6 px-5 py-10">
      <EventHeader event={event} />

      {!guestName ? (
        <NameGate event={event} onDone={saveName} />
      ) : view === 'video' ? (
        <VideoView event={event} guestName={guestName} onBack={() => setView('home')} />
      ) : view === 'voice' ? (
        <VoiceView event={event} guestName={guestName} onBack={() => setView('home')} />
      ) : view === 'photo' && pendingPhotoUrl ? (
        <div className="rounded-3xl border border-ink/5 bg-white p-5 shadow-sm">
          <h2 className="font-display text-lg font-bold">📷 Looking good?</h2>
          <div className="relative mt-4 overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pendingPhotoUrl}
              alt="Your photo"
              className="w-full object-cover"
              style={{
                filter: canFilter
                  ? FILTERS.find((f) => f.key === filter)?.css
                  : undefined,
              }}
            />
            {frameOn && (
              <span
                className="absolute bottom-3 left-3 font-serif text-sm font-semibold text-white"
                style={{ textShadow: '0 1px 8px rgba(0,0,0,0.55)' }}
              >
                {frameText}
              </span>
            )}
          </div>

          {canFilter && (
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    filter === f.key
                      ? 'bg-ink text-white'
                      : 'border border-ink/15 text-stone hover:text-ink'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm font-medium">
            <input
              type="checkbox"
              checked={frameOn}
              onChange={(e) => setFrameOn(e.target.checked)}
            />
            Stamp with &ldquo;{frameText}&rdquo;
          </label>

          <div className="mt-4 flex gap-3">
            <button
              onClick={confirmPendingPhoto}
              disabled={saving}
              className="bg-gradient-brand flex-1 rounded-full py-3.5 text-sm font-semibold text-white shadow-lg shadow-gold/25 disabled:opacity-60"
            >
              {saving ? 'Adding…' : 'Add to guestbook ✨'}
            </button>
            <button
              onClick={() => {
                discardPendingPhoto();
                photoInputRef.current?.click();
              }}
              className="rounded-full border border-ink/15 px-6 py-3.5 text-sm font-semibold"
            >
              Retake
            </button>
          </div>
          <button
            onClick={discardPendingPhoto}
            className="mt-3 w-full text-center text-sm text-stone hover:text-ink"
          >
            Cancel
          </button>
        </div>
      ) : (
        <>
          <UploadStrip eventId={event.id} />
          <MyMemories eventId={event.id} />
          {revealed ? (
            <a
              href={`/e/${event.code}/gallery`}
              className="bg-gradient-brand block rounded-3xl p-5 text-white shadow-lg shadow-gold/25 transition-transform active:scale-[0.99]"
            >
              <p className="font-display text-lg font-bold">✨ The gallery is open</p>
              <p className="mt-0.5 text-sm text-white/85">
                See every photo, video and voice message →
              </p>
            </a>
          ) : (
            <ActivityCard
              code={event.code}
              revealLabel={event.revealLabel}
              doneCount={doneCount}
            />
          )}

          <div className="space-y-3">
            <button
              onClick={() => shotsLeft > 0 && photoInputRef.current?.click()}
              disabled={shotsLeft <= 0}
              className="flex w-full items-center gap-4 rounded-3xl border border-ink/5 bg-white p-5 text-left shadow-sm transition-transform active:scale-[0.99] disabled:opacity-50"
            >
              <span className="bg-blush flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl">
                📷
              </span>
              <span className="flex-1">
                <span className="block font-display text-lg font-bold">Take a photo</span>
                <span className="block text-sm text-stone">
                  {shotsLeft > 0
                    ? `${shotsLeft} of ${event.photoLimit} shots left — make them count`
                    : 'All shots used — beautifully done 📸'}
                </span>
              </span>
            </button>

            {event.videoEnabled && (
              <button
                onClick={() => setView('video')}
                className="flex w-full items-center gap-4 rounded-3xl border border-ink/5 bg-white p-5 text-left shadow-sm transition-transform active:scale-[0.99]"
              >
                <span className="bg-sage flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl">
                  🎬
                </span>
                <span className="flex-1">
                  <span className="block font-display text-lg font-bold">
                    Capture a special moment
                  </span>
                  <span className="block text-sm text-stone">
                    15 seconds of video — a message, a toast, a dance
                  </span>
                </span>
              </button>
            )}

            {event.audioEnabled && (
              <button
                onClick={() => setView('voice')}
                className="flex w-full items-center gap-4 rounded-3xl border border-ink/5 bg-white p-5 text-left shadow-sm transition-transform active:scale-[0.99]"
              >
                <span className="bg-blush flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl">
                  🎙️
                </span>
                <span className="flex-1">
                  <span className="block font-display text-lg font-bold">Leave a voice message</span>
                  <span className="block text-sm text-stone">
                    &ldquo;{event.voicePrompt}&rdquo;
                  </span>
                </span>
              </button>
            )}
          </div>

          <p className="text-center text-xs text-stone">
            Signed in as <span className="font-semibold text-ink">{guestName}</span>{' '}
            ·{' '}
            <button
              className="underline underline-offset-2 hover:text-ink"
              onClick={() => {
                localStorage.removeItem(nameKey);
                setGuestName(null);
              }}
            >
              not you?
            </button>
          </p>
        </>
      )}

      {/* Always mounted so "Retake" can re-open the camera from any view */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          onPhotoPicked(e.target.files);
          e.target.value = '';
        }}
      />

      <p className="text-center text-[11px] leading-relaxed text-stone/70">
        Powered by The Guestbook · Your contribution is shared only with the
        hosts&apos; private gallery.
      </p>
    </main>
  );
}
