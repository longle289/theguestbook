'use client';

// The guest capture flow — what opens when a guest scans the event QR code.
// Mobile-first, no account, three taps to leave a memory. Uploads ride the
// offline-resilient queue (IndexedDB + retry). Design rules: no OS emoji
// as icons (SVG set in components/icons), frames are the photobooth magic,
// photos show on the inspiration wall, video/voice stay sealed for the
// reveal.

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { EventInfo } from '@/lib/events';
import { uploadQueue } from '@/lib/upload/uploader';
import { useUploadQueue } from '@/lib/upload/useUploadQueue';
import { useRecorder } from '@/lib/capture/useRecorder';
import { extForMime } from '@/lib/upload/mime';
import { bakeFramedPhoto, FRAMES, type FrameId } from '@/lib/capture/frames';
import {
  CameraIcon,
  CheckIcon,
  ChevronIcon,
  FlipIcon,
  FoliageCorner,
  MicIcon,
  MoonIcon,
  SparkleIcon,
  VideoIcon,
  WallIcon,
} from '@/components/icons';

type View = 'home' | 'video' | 'voice' | 'photo';

const VIDEO_MAX_S = 15;
const VOICE_MAX_S = 60;

const FILTERS = [
  { key: 'original', label: 'Original', css: '' },
  { key: 'warm', label: 'Warm', css: 'sepia(0.22) saturate(1.15) contrast(1.05)' },
  { key: 'mono', label: 'B&W', css: 'grayscale(1) contrast(1.08)' },
  { key: 'matte', label: 'Matte', css: 'brightness(1.05) contrast(0.94) saturate(0.85)' },
] as const;
type FilterKey = (typeof FILTERS)[number]['key'];

function supportsCanvasFilter(): boolean {
  if (typeof document === 'undefined') return false;
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return false;
  ctx.filter = 'grayscale(1)';
  return ctx.filter !== 'none';
}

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

/* ---------- header ------------------------------------------------------ */

function monogram(title: string): string {
  const words = title.split(/[^\p{L}]+/u).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}·${words[1][0]}`.toUpperCase();
  return title.slice(0, 2).toUpperCase();
}

function EventHeader({ event }: { event: EventInfo }) {
  const date = new Date(event.eventDate + 'T00:00:00');
  const dateLabel = date.toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return (
    <header className="text-center">
      <div className="bg-gradient-brand mx-auto flex h-16 w-16 items-center justify-center rounded-full p-[2.5px] shadow-lg shadow-gold/20">
        <span className="flex h-full w-full items-center justify-center rounded-full bg-white font-display text-lg font-bold tracking-tight">
          {monogram(event.title)}
        </span>
      </div>
      <h1 className="mt-4 font-display text-4xl font-bold tracking-tight">
        {event.title}
      </h1>
      <p className="mt-1 text-sm text-stone">{dateLabel}</p>
      <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-4 py-1.5 text-xs font-semibold shadow-sm">
        <MoonIcon className="h-3.5 w-3.5 text-gold" />
        Gallery reveals {event.revealLabel}
      </span>
    </header>
  );
}

/* ---------- upload status + my memories -------------------------------- */

function UploadStrip({ eventId }: { eventId: string }) {
  const items = useUploadQueue().filter((i) => i.eventId === eventId);
  const pending = items.filter(
    (i) => i.status === 'queued' || i.status === 'uploading'
  );
  if (items.length === 0 || pending.length === 0) return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-gold/20 bg-sage/60 px-4 py-3 text-sm font-medium">
      <span className="border-ink/15 border-t-ink h-4 w-4 flex-none animate-spin rounded-full border-2" />
      Saving {pending.length} {pending.length === 1 ? 'memory' : 'memories'} —
      keep this page open. Bad signal? We&apos;ll finish when you&apos;re back
      in range.
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'done') {
    return (
      <span className="bg-gradient-brand absolute bottom-1 right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full p-[3px] text-white shadow-sm">
        <CheckIcon className="h-full w-full" />
      </span>
    );
  }
  if (status === 'error') {
    return (
      <span className="absolute bottom-1 right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-white">
        !
      </span>
    );
  }
  return (
    <span className="absolute bottom-1 right-1 h-4.5 w-4.5 animate-pulse rounded-full border-2 border-white bg-stone/70" />
  );
}

interface PreviewTarget {
  kind: string;
  url: string;
  revoke: boolean;
  guestName?: string;
}

function MyMemories({ eventId }: { eventId: string }) {
  const items = useUploadQueue().filter((i) => i.eventId === eventId);
  const [preview, setPreview] = useState<PreviewTarget | null>(null);

  if (items.length === 0) return null;
  const icons: Record<string, React.ReactNode> = {
    photo: <CameraIcon className="h-5 w-5 text-gold" />,
    video: <VideoIcon className="h-5 w-5 text-gold" />,
    audio: <MicIcon className="h-5 w-5 text-gold" />,
  };

  function open(i: (typeof items)[number]) {
    // Full quality once uploaded; the local blob while still in flight.
    if (i.status === 'done' && i.session?.key) {
      setPreview({ kind: i.kind, url: `/api/media/${i.session.key}`, revoke: false });
    } else if (i.blob) {
      setPreview({ kind: i.kind, url: URL.createObjectURL(i.blob), revoke: true });
    } else if (i.thumb) {
      setPreview({ kind: i.kind, url: i.thumb, revoke: false });
    }
  }

  function close() {
    if (preview?.revoke) URL.revokeObjectURL(preview.url);
    setPreview(null);
  }

  return (
    <div className="rounded-3xl border border-ink/5 bg-white p-4 shadow-sm">
      <p className="text-sm font-semibold">Your memories · {items.length}</p>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {items.map((i) => (
          <button
            key={i.id}
            onClick={() => open(i)}
            aria-label={`Preview your ${i.kind}`}
            className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-blush/70 transition-transform active:scale-95"
            title={`${i.kind} — ${i.status}`}
          >
            {i.thumb ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={i.thumb} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center">
                {icons[i.kind]}
              </span>
            )}
            <StatusBadge status={i.status} />
          </button>
        ))}
      </div>

      {preview && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink/95 p-5"
          onClick={close}
        >
          <button
            onClick={close}
            aria-label="Close preview"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-xl text-white"
          >
            ×
          </button>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
            {preview.kind === 'photo' && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview.url}
                alt="Your memory"
                className="max-h-[78vh] w-full rounded-2xl object-contain"
              />
            )}
            {preview.kind === 'video' && (
              <video
                src={preview.url}
                controls
                playsInline
                autoPlay
                className="max-h-[78vh] w-full rounded-2xl bg-black"
              />
            )}
            {preview.kind === 'audio' && (
              <div className="rounded-3xl bg-white p-6 text-center">
                <span className="bg-gradient-brand mx-auto flex h-16 w-16 items-center justify-center rounded-full p-4 text-white">
                  <MicIcon className="h-full w-full" />
                </span>
                <audio src={preview.url} controls autoPlay className="mt-5 w-full" />
              </div>
            )}
          </div>
          <p className="mt-4 text-sm text-white/60">Tap anywhere to close</p>
        </div>
      )}
    </div>
  );
}

/* ---------- the inspiration wall ---------------------------------------- */

interface Activity {
  count: number;
  names: string[];
  wall: { key: string; name: string | null }[];
}

const TILTS = ['-rotate-2', 'rotate-1', 'rotate-2', '-rotate-1'];

function GuestbookPulse({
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
    <div className="rounded-3xl border border-ink/5 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <WallIcon className="h-4.5 w-4.5 text-gold" />
        <p className="font-display text-lg font-bold">The wall so far</p>
      </div>
      {activity.wall.length > 0 && (
        <div className="mt-4 flex gap-3 overflow-x-auto pb-2 pt-1">
          {activity.wall.map((w, i) => (
            <figure
              key={w.key}
              className={`w-24 shrink-0 rounded-[3px] bg-white p-1.5 pb-4 shadow-[0_4px_16px_-4px_rgba(23,22,28,0.3)] ${TILTS[i % TILTS.length]}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/media/${w.key}`}
                alt=""
                loading="lazy"
                className="h-20 w-full rounded-[2px] bg-blush object-cover"
              />
              {w.name && (
                <figcaption className="mt-1 truncate text-center text-[9px] text-stone">
                  {w.name}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      )}
      <p className="mt-3 flex items-center gap-1.5 text-xs text-stone">
        <MoonIcon className="h-3.5 w-3.5 flex-none text-gold" />
        {activity.count} {activity.count === 1 ? 'memory' : 'memories'} from{' '}
        {others}. Videos &amp; voice messages stay sealed until {revealLabel}.
      </p>
    </div>
  );
}

/* ---------- name gate ---------------------------------------------------- */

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
          Let&apos;s go
        </button>
      </form>
    </div>
  );
}

/* ---------- frame previews ---------------------------------------------- */

const CONFETTI_PREVIEW = [
  { top: '4%', left: '6%', c: '#e8467c', s: 5 },
  { top: '9%', left: '86%', c: '#f59e0b', s: 4 },
  { top: '3%', left: '46%', c: '#fff', s: 3 },
  { top: '14%', left: '20%', c: '#f0653f', s: 3 },
  { top: '86%', left: '10%', c: '#f59e0b', s: 4 },
  { top: '92%', left: '55%', c: '#e8467c', s: 5 },
  { top: '84%', left: '84%', c: '#fff', s: 4 },
  { top: '48%', left: '4%', c: '#fdeaf2', s: 3 },
  { top: '40%', left: '93%', c: '#e8467c', s: 3 },
  { top: '68%', left: '95%', c: '#f59e0b', s: 3 },
];

function FramedPreview({
  url,
  css,
  frame,
  title,
  date,
}: {
  url: string;
  css?: string;
  frame: FrameId;
  title: string;
  date: string;
}) {
  const caption = `${title} · ${date}`;
  /* eslint-disable @next/next/no-img-element */
  const img = (
    <img src={url} alt="Your photo" className="w-full object-cover" style={{ filter: css }} />
  );
  /* eslint-enable @next/next/no-img-element */

  if (frame === 'booth') {
    return (
      <div className="bg-white p-[4.5%] pb-0 shadow-inner">
        {img}
        <p className="flex h-14 items-center justify-center font-serif text-sm font-semibold italic text-ink">
          {caption}
        </p>
      </div>
    );
  }
  return (
    <div className="relative overflow-hidden">
      {img}
      {(frame === 'script' || frame === 'wreath' || frame === 'deco') && (
        <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-b from-transparent to-black/45" />
      )}
      {(frame === 'script' || frame === 'wreath') && (
        <div className="absolute inset-x-0 bottom-[4%] text-center text-white">
          {frame === 'wreath' && (
            <div className="mx-auto -mb-2 flex w-40 justify-between">
              <FoliageCorner className="w-12 -scale-x-100 opacity-90 brightness-[3]" />
              <FoliageCorner className="w-12 opacity-90 brightness-[3]" />
            </div>
          )}
          <p
            className="font-script text-4xl leading-tight"
            style={{ textShadow: '0 2px 10px rgba(0,0,0,0.5)' }}
          >
            {title}
          </p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.3em]">
            {date}
          </p>
        </div>
      )}
      {frame === 'deco' && (
        <>
          {(['left-[4%] top-[4%]', 'right-[4%] top-[4%] rotate-90', 'right-[4%] bottom-[4%] rotate-180', 'left-[4%] bottom-[4%] -rotate-90'] as const).map(
            (pos) => (
              <span
                key={pos}
                className={`absolute h-10 w-10 border-l-[3px] border-t-[3px] border-gold ${pos}`}
              />
            )
          )}
          <div className="absolute inset-x-0 bottom-[5%] text-center text-white">
            <p
              className="font-serif text-lg font-semibold uppercase tracking-[0.25em]"
              style={{ textShadow: '0 1px 8px rgba(0,0,0,0.5)' }}
            >
              {title}
            </p>
            <p className="mt-0.5 text-[10px] tracking-[0.2em]">{date}</p>
          </div>
        </>
      )}
      {frame === 'film' && (
        <>
          {(['top-0', 'bottom-0'] as const).map((pos) => (
            <div
              key={pos}
              className={`absolute inset-x-0 ${pos} flex h-[11%] items-center justify-around bg-[#101012] px-1`}
            >
              {Array.from({ length: 7 }).map((_, i) => (
                <span key={i} className="h-[42%] w-[7%] rounded-[2px] bg-[#f2f0ec]" />
              ))}
            </div>
          ))}
        </>
      )}
      {frame === 'confetti' && (
        <>
          <div className="absolute inset-[3%] rounded-lg border-2 border-white/95" />
          {CONFETTI_PREVIEW.map((d, i) => (
            <span
              key={i}
              className="absolute rounded-full"
              style={{
                top: d.top,
                left: d.left,
                width: d.s,
                height: d.s,
                background: d.c,
              }}
            />
          ))}
          <p
            className="absolute bottom-[4%] left-[5%] text-xs font-bold text-white"
            style={{ textShadow: '0 1px 6px rgba(0,0,0,0.5)' }}
          >
            {caption}
          </p>
        </>
      )}
      {frame === 'botanical' && (
        <>
          <div className="absolute inset-[2.8%] rounded-sm border-2 border-[#7d8a6f]" />
          <div className="absolute inset-[5%] rounded-sm border border-gold/70" />
          <FoliageCorner className="absolute left-[4.5%] top-[4.5%] w-12" />
          <FoliageCorner className="absolute bottom-[4.5%] right-[4.5%] w-12 rotate-180" />
          <p className="absolute bottom-[7%] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/90 px-3 py-1 font-serif text-[11px] font-semibold italic text-ink">
            {caption}
          </p>
        </>
      )}
    </div>
  );
}

function FrameSwatch({ id }: { id: FrameId }) {
  const base = 'h-12 w-12 rounded-lg overflow-hidden relative';
  switch (id) {
    case 'none':
      return <div className={`${base} bg-[radial-gradient(circle_at_30%_25%,#fdeaf2,#f9b8d0_70%)]`} />;
    case 'script':
      return (
        <div className={`${base} bg-[radial-gradient(circle_at_30%_25%,#fdeaf2,#f9b8d0_70%)]`}>
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-b from-transparent to-black/50" />
          <span className="font-script absolute inset-x-0 bottom-0.5 text-center text-sm leading-none text-white">
            Ab
          </span>
        </div>
      );
    case 'wreath':
      return (
        <div className={`${base} bg-[radial-gradient(circle_at_30%_25%,#fdeaf2,#f9b8d0_70%)]`}>
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-b from-transparent to-black/50" />
          <div className="absolute inset-x-1 bottom-0.5 flex justify-between">
            <FoliageCorner className="w-4 -scale-x-100 brightness-[3]" />
            <FoliageCorner className="w-4 brightness-[3]" />
          </div>
        </div>
      );
    case 'deco':
      return (
        <div className={`${base} bg-[radial-gradient(circle_at_30%_25%,#fdeaf2,#f9b8d0_70%)]`}>
          <span className="absolute left-1 top-1 h-3 w-3 border-l-2 border-t-2 border-gold" />
          <span className="absolute right-1 top-1 h-3 w-3 rotate-90 border-l-2 border-t-2 border-gold" />
          <span className="absolute bottom-1 right-1 h-3 w-3 rotate-180 border-l-2 border-t-2 border-gold" />
          <span className="absolute bottom-1 left-1 h-3 w-3 -rotate-90 border-l-2 border-t-2 border-gold" />
        </div>
      );
    case 'booth':
      return (
        <div className={`${base} bg-white p-1 pb-3 shadow-inner`}>
          <div className="h-full w-full rounded-[2px] bg-[radial-gradient(circle_at_30%_25%,#fdeaf2,#f9b8d0_70%)]" />
        </div>
      );
    case 'film':
      return (
        <div className={`${base} bg-[radial-gradient(circle_at_30%_25%,#fdeaf2,#f9b8d0_70%)]`}>
          {(['top-0', 'bottom-0'] as const).map((pos) => (
            <div key={pos} className={`absolute inset-x-0 ${pos} flex h-[22%] items-center justify-around bg-[#101012]`}>
              {Array.from({ length: 3 }).map((_, i) => (
                <span key={i} className="h-[40%] w-[14%] rounded-[1px] bg-[#f2f0ec]" />
              ))}
            </div>
          ))}
        </div>
      );
    case 'confetti':
      return (
        <div className={`${base} bg-[radial-gradient(circle_at_30%_25%,#fdeaf2,#f9b8d0_70%)]`}>
          <span className="absolute left-1 top-1 h-1.5 w-1.5 rounded-full bg-gold" />
          <span className="absolute right-1.5 top-2 h-1 w-1 rounded-full bg-white" />
          <span className="absolute bottom-1.5 left-2 h-1 w-1 rounded-full bg-[#e8467c]" />
          <span className="absolute bottom-2 right-1 h-1.5 w-1.5 rounded-full bg-white" />
          <div className="absolute inset-1 rounded-md border border-white" />
        </div>
      );
    case 'botanical':
      return (
        <div className={`${base} bg-[radial-gradient(circle_at_30%_25%,#fdeaf2,#f9b8d0_70%)]`}>
          <div className="absolute inset-1 rounded-sm border border-[#7d8a6f]" />
          <FoliageCorner className="absolute left-0.5 top-0.5 w-5" />
        </div>
      );
  }
}

/* ---------- capture views ------------------------------------------------ */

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
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <VideoIcon className="h-5 w-5 text-gold" /> A special moment
        </h2>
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
                  className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 p-2.5 text-ink shadow-md"
                >
                  <FlipIcon className="h-full w-full" />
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
            {/* Keepsake frame — presentation only; the file is never re-encoded */}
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
                Add to guestbook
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
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <MicIcon className="h-5 w-5 text-gold" /> Voice message
        </h2>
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
            <span className="bg-gradient-brand flex h-20 w-20 animate-pulse items-center justify-center rounded-full p-5 text-white">
              <MicIcon className="h-full w-full" />
            </span>
            <p className="font-display text-2xl font-bold tabular-nums">
              {r.seconds}s{' '}
              <span className="text-sm font-medium text-stone">/ {VOICE_MAX_S}s</span>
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
                Add to guestbook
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

/* ---------- main --------------------------------------------------------- */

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
  const [frame, setFrame] = useState<FrameId>('script');
  const [saving, setSaving] = useState(false);
  const canFilter = useMemo(() => supportsCanvasFilter(), []);
  const dateLabel = new Date(event.eventDate + 'T00:00:00').toLocaleDateString(
    'en-AU',
    { day: '2-digit', month: '2-digit', year: 'numeric' }
  );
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

  const unlimited = event.photoLimit <= 0;

  async function confirmPendingPhoto() {
    if (!pendingPhoto || !guestName || saving) return;
    if (!unlimited && shotsLeft <= 0) return;
    setSaving(true);
    try {
      const css = FILTERS.find((f) => f.key === filter)?.css ?? '';
      const wantsBake = (css !== '' && canFilter) || frame !== 'none';
      let payload: Blob = pendingPhoto;
      let filename = pendingPhoto.name || `photo-${Date.now()}.jpg`;
      if (wantsBake) {
        try {
          payload = await bakeFramedPhoto(
            pendingPhoto,
            canFilter ? css : '',
            frame,
            { title: event.title, date: dateLabel }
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
      if (!unlimited) {
        const left = shotsLeft - 1;
        localStorage.setItem(shotsKey, String(left));
        setShotsLeft(left);
      }
      discardPendingPhoto();
    } finally {
      setSaving(false);
    }
  }

  if (!hydrated) {
    return <main className="mx-auto max-w-md px-5 py-10" />;
  }

  const actionCard =
    'flex w-full items-center gap-4 rounded-3xl border border-ink/5 bg-white p-5 text-left shadow-sm transition-transform active:scale-[0.99]';
  const iconTile =
    'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#fdeaf2,#fff1e2)] text-ink';

  return (
    <main className="mx-auto max-w-md space-y-5 px-5 py-10">
      <EventHeader event={event} />

      {!guestName ? (
        <NameGate event={event} onDone={saveName} />
      ) : view === 'video' ? (
        <VideoView event={event} guestName={guestName} onBack={() => setView('home')} />
      ) : view === 'voice' ? (
        <VoiceView event={event} guestName={guestName} onBack={() => setView('home')} />
      ) : view === 'photo' && pendingPhotoUrl ? (
        <div className="rounded-3xl border border-ink/5 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <SparkleIcon className="h-5 w-5 text-gold" /> Make it a keepsake
          </h2>

          <div className="mt-4 overflow-hidden rounded-2xl">
            <FramedPreview
              url={pendingPhotoUrl}
              css={canFilter ? FILTERS.find((f) => f.key === filter)?.css : undefined}
              frame={frame}
              title={event.title}
              date={dateLabel}
            />
          </div>

          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-stone">
            Frame
          </p>
          <div className="mt-2 flex gap-3 overflow-x-auto pb-1">
            {FRAMES.map((f) => (
              <button
                key={f.id}
                onClick={() => setFrame(f.id)}
                className={`flex shrink-0 flex-col items-center gap-1.5 rounded-xl p-1.5 transition-colors ${
                  frame === f.id ? 'bg-blush' : 'hover:bg-bone'
                }`}
              >
                <span
                  className={`rounded-lg ${
                    frame === f.id ? 'ring-2 ring-gold ring-offset-1' : ''
                  }`}
                >
                  <FrameSwatch id={f.id} />
                </span>
                <span className="text-[10px] font-semibold">{f.label}</span>
              </button>
            ))}
          </div>

          {canFilter && (
            <>
              <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-stone">
                Filter
              </p>
              <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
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
            </>
          )}

          <div className="mt-5 flex gap-3">
            <button
              onClick={confirmPendingPhoto}
              disabled={saving}
              className="bg-gradient-brand flex-1 rounded-full py-3.5 text-sm font-semibold text-white shadow-lg shadow-gold/25 disabled:opacity-60"
            >
              {saving ? 'Adding…' : 'Add to guestbook'}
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
              <p className="flex items-center gap-2 font-display text-lg font-bold">
                <SparkleIcon className="h-5 w-5" /> The gallery is open
              </p>
              <p className="mt-0.5 text-sm text-white/85">
                See every photo, video and voice message →
              </p>
            </a>
          ) : (
            <GuestbookPulse
              code={event.code}
              revealLabel={event.revealLabel}
              doneCount={doneCount}
            />
          )}

          <div className="space-y-3">
            <button
              onClick={() =>
                (unlimited || shotsLeft > 0) && photoInputRef.current?.click()
              }
              disabled={!unlimited && shotsLeft <= 0}
              className={`${actionCard} disabled:opacity-50`}
            >
              <span className={iconTile}>
                <CameraIcon className="h-6 w-6" />
              </span>
              <span className="flex-1">
                <span className="block font-display text-lg font-bold">Take a photo</span>
                <span className="block text-sm text-stone">
                  {unlimited
                    ? 'Snap away — pick a frame, make it a keepsake'
                    : shotsLeft > 0
                      ? `${shotsLeft} of ${event.photoLimit} shots left — pick a frame, make it count`
                      : 'All shots used — beautifully done'}
                </span>
              </span>
              <ChevronIcon className="h-4 w-4 text-stone/50" />
            </button>

            {event.videoEnabled && (
              <button onClick={() => setView('video')} className={actionCard}>
                <span className={iconTile}>
                  <VideoIcon className="h-6 w-6" />
                </span>
                <span className="flex-1">
                  <span className="block font-display text-lg font-bold">
                    Capture a special moment
                  </span>
                  <span className="block text-sm text-stone">
                    15 seconds of video — a message, a toast, a dance
                  </span>
                </span>
                <ChevronIcon className="h-4 w-4 text-stone/50" />
              </button>
            )}

            {event.audioEnabled && (
              <button onClick={() => setView('voice')} className={actionCard}>
                <span className={iconTile}>
                  <MicIcon className="h-6 w-6" />
                </span>
                <span className="flex-1">
                  <span className="block font-display text-lg font-bold">
                    Leave a voice message
                  </span>
                  <span className="block text-sm text-stone">
                    &ldquo;{event.voicePrompt}&rdquo;
                  </span>
                </span>
                <ChevronIcon className="h-4 w-4 text-stone/50" />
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
