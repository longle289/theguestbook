'use client';

// The reveal gallery — keepsake cards matching the guest capture preview.
// Same component serves the host view (canModerate: hide/unhide/delete)
// and the guest view after the reveal (display only).

import { useState } from 'react';
import type { Contribution } from '@/lib/server/contributions';

const KIND_ICON: Record<string, string> = { photo: '📷', video: '🎬', audio: '🎙️' };

function timeLabel(iso: string) {
  return new Date(iso).toLocaleString('en-AU', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function MemoryCard({
  c,
  eventId,
  eventTitle,
  canModerate,
  onChange,
}: {
  c: Contribution;
  eventId: string;
  eventTitle: string;
  canModerate: boolean;
  onChange: (key: string, action: 'hide' | 'unhide' | 'delete') => void;
}) {
  const [busy, setBusy] = useState(false);
  const src = `/api/media/${c.key}`;

  async function act(action: 'hide' | 'unhide' | 'delete') {
    if (action === 'delete' && !window.confirm('Delete this memory forever?')) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/events/${eventId}/moderate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: c.key, action }),
      });
      if (res.ok) onChange(c.key, action);
    } finally {
      setBusy(false);
    }
  }

  return (
    <figure
      className={`break-inside-avoid rounded-2xl border border-ink/10 bg-bone p-3 shadow-sm ${
        c.status === 'hidden' ? 'opacity-45' : ''
      }`}
    >
      {c.kind === 'photo' && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={`Photo from ${c.guestName ?? 'a guest'}`}
          loading="lazy"
          className="w-full rounded-xl bg-blush object-cover"
        />
      )}
      {c.kind === 'video' && (
        <video src={src} controls playsInline preload="metadata" className="w-full rounded-xl bg-ink" />
      )}
      {c.kind === 'audio' && (
        <div className="rounded-xl bg-blush/60 p-4">
          <p className="text-2xl">🎙️</p>
          <p className="mt-1 font-display text-sm font-bold">
            &ldquo;To {eventTitle}…&rdquo;
          </p>
          <audio src={src} controls preload="metadata" className="mt-3 w-full" />
        </div>
      )}
      <figcaption className="flex items-center justify-between px-1 pt-2.5">
        <div>
          <p className="font-display text-sm font-bold">
            {c.guestName ?? 'Someone lovely'}
          </p>
          <p className="text-[11px] text-stone">
            {KIND_ICON[c.kind]} {timeLabel(c.at)}
            {c.status === 'hidden' && ' · hidden from gallery'}
          </p>
        </div>
        {canModerate && (
          <div className="flex gap-1.5">
            <button
              disabled={busy}
              onClick={() => act(c.status === 'hidden' ? 'unhide' : 'hide')}
              title={c.status === 'hidden' ? 'Show in gallery' : 'Hide from gallery'}
              className="rounded-full border border-ink/15 px-2.5 py-1 text-xs hover:border-ink/30 disabled:opacity-50"
            >
              {c.status === 'hidden' ? '👁️ Show' : '🙈 Hide'}
            </button>
            <button
              disabled={busy}
              onClick={() => act('delete')}
              title="Delete forever"
              className="rounded-full border border-red-200 px-2.5 py-1 text-xs text-red-600 hover:border-red-400 disabled:opacity-50"
            >
              🗑️
            </button>
          </div>
        )}
      </figcaption>
    </figure>
  );
}

export default function GalleryGrid({
  initial,
  eventId,
  eventTitle,
  canModerate = false,
}: {
  initial: Contribution[];
  eventId: string;
  eventTitle: string;
  canModerate?: boolean;
}) {
  const [items, setItems] = useState(initial);

  function onChange(key: string, action: 'hide' | 'unhide' | 'delete') {
    setItems((prev) =>
      action === 'delete'
        ? prev.filter((i) => i.key !== key)
        : prev.map((i) =>
            i.key === key
              ? { ...i, status: action === 'hide' ? ('hidden' as const) : ('visible' as const) }
              : i
          )
    );
  }

  if (items.length === 0) {
    return (
      <p className="rounded-3xl border border-ink/5 bg-white p-8 text-center text-stone">
        No memories here yet.
      </p>
    );
  }

  return (
    <div className="columns-1 gap-4 space-y-4 sm:columns-2 lg:columns-3">
      {items.map((c) => (
        <MemoryCard
          key={c.key}
          c={c}
          eventId={eventId}
          eventTitle={eventTitle}
          canModerate={canModerate}
          onChange={onChange}
        />
      ))}
    </div>
  );
}
