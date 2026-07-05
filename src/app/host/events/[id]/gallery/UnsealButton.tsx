'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function UnsealButton({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      disabled={busy}
      onClick={async () => {
        if (
          !window.confirm(
            'Break the seal? You chose to keep the surprise until the reveal — this lets you see everything now.'
          )
        )
          return;
        setBusy(true);
        const res = await fetch(`/api/events/${eventId}/unseal`, { method: 'POST' });
        if (res.ok) router.refresh();
        else setBusy(false);
      }}
      className="rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold text-white/90 hover:border-white/60 disabled:opacity-50"
    >
      {busy ? 'Unsealing…' : 'Break the seal early'}
    </button>
  );
}
