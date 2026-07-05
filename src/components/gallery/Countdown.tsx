'use client';

import { useEffect, useState } from 'react';

function parts(msLeft: number) {
  const s = Math.max(0, Math.floor(msLeft / 1000));
  return {
    h: Math.floor(s / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

/** Ticking countdown to the reveal; reloads when it hits zero. */
export default function Countdown({ revealAt }: { revealAt: string }) {
  const target = new Date(revealAt).getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= target) window.location.reload();
    }, 1000);
    return () => clearInterval(t);
  }, [target]);

  const { h, m, s } = parts(target - now);
  const cell = 'rounded-2xl bg-white/10 px-4 py-3 font-display text-3xl font-bold tabular-nums';
  return (
    <div className="flex items-center justify-center gap-3 text-white">
      <span className={cell}>{String(h).padStart(2, '0')}</span>
      <span className="text-xl text-white/60">:</span>
      <span className={cell}>{String(m).padStart(2, '0')}</span>
      <span className="text-xl text-white/60">:</span>
      <span className={cell}>{String(s).padStart(2, '0')}</span>
    </div>
  );
}
