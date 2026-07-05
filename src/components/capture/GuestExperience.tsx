'use client';

// The guest capture flow — what opens when a guest scans the event QR code.
// Mobile-first, no account, three taps to leave a memory. Uploads ride the
// offline-resilient queue (IndexedDB + retry), so a captured memory is never
// lost to venue dead spots — guests just need to keep the tab open until
// the status strip says everything is saved.

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { EventInfo } from '@/lib/events';
import { uploadQueue } from '@/lib/upload/uploader';
import { useUploadQueue } from '@/lib/upload/useUploadQueue';
import { useRecorder } from '@/lib/capture/useRecorder';
import { extForMime } from '@/lib/upload/mime';

type View = 'home' | 'video' | 'voice';

const VIDEO_MAX_S = 15;
const VOICE_MAX_S = 60;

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
        <h2 className="font-display text-lg font-bold">🎬 15-second video</h2>
        <button onClick={onBack} className="text-sm font-medium text-stone hover:text-ink">
          ← Back
        </button>
      </div>
      <div className="mt-4 space-y-3">
        {(r.stage === 'live' || r.stage === 'recording') && (
          <>
            <video
              ref={liveRef}
              muted
              playsInline
              className="aspect-[3/4] w-full rounded-2xl bg-ink object-cover"
            />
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
            <video
              src={r.previewUrl}
              controls
              playsInline
              className="aspect-[3/4] w-full rounded-2xl bg-ink object-cover"
            />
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

  useEffect(() => {
    uploadQueue.init();
  }, []);

  function saveName(name: string) {
    localStorage.setItem(nameKey, name);
    setGuestName(name);
  }

  async function onPhotos(files: FileList | null) {
    if (!files || !guestName) return;
    let left = shotsLeft;
    for (const file of Array.from(files)) {
      if (left <= 0) break;
      await uploadQueue.enqueue(
        file,
        'photo',
        file.name || `photo-${Date.now()}.jpg`,
        { eventId: event.id, guestName }
      );
      left -= 1;
    }
    localStorage.setItem(shotsKey, String(left));
    setShotsLeft(left);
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
      ) : (
        <>
          <UploadStrip eventId={event.id} />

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
                  <span className="block font-display text-lg font-bold">Record a video</span>
                  <span className="block text-sm text-stone">15 seconds of the night</span>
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

          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              onPhotos(e.target.files);
              e.target.value = '';
            }}
          />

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

      <p className="text-center text-[11px] leading-relaxed text-stone/70">
        Powered by The Guestbook · Your contribution is shared only with the
        hosts&apos; private gallery.
      </p>
    </main>
  );
}
