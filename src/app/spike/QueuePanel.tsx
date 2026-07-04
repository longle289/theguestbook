'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { uploadQueue } from '@/lib/upload/uploader';
import { useUploadQueue } from '@/lib/upload/useUploadQueue';

function formatBytes(n: number) {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

const KIND_ICON: Record<string, string> = { photo: '📷', video: '🎬', audio: '🎙️' };

function subscribeOnline(cb: () => void) {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
}

export default function QueuePanel() {
  const items = useUploadQueue();
  const [flaky, setFlaky] = useState(false);
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  );

  useEffect(() => {
    uploadQueue.init();
  }, []);

  const pending = items.filter((i) => i.status === 'queued' || i.status === 'uploading');

  return (
    <div className="space-y-3 rounded-xl border border-neutral-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">Upload queue</h2>
        <div className="flex items-center gap-4 text-sm">
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={flaky}
              onChange={(e) => {
                setFlaky(e.target.checked);
                uploadQueue.flakyRate = e.target.checked ? 0.4 : 0;
              }}
            />
            Simulate flaky network
          </label>
          <span className={online ? 'text-green-600' : 'text-amber-600'}>
            {online ? '● Online' : '○ Offline'}
          </span>
        </div>
      </div>

      {pending.length > 0 && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Uploading {pending.length} item{pending.length > 1 ? 's' : ''} — please keep
          this page open. If you lose signal, we&apos;ll finish automatically when
          you&apos;re back in range.
        </p>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-neutral-500">Nothing captured yet.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((i) => (
            <li key={i.id} className="flex items-center gap-3 text-sm">
              <span>{KIND_ICON[i.kind]}</span>
              <span className="w-40 truncate" title={i.filename}>
                {i.filename}
              </span>
              <span className="w-16 text-right text-neutral-500">
                {formatBytes(i.size)}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    i.status === 'done'
                      ? 'bg-green-500'
                      : i.status === 'error'
                        ? 'bg-red-400'
                        : 'bg-neutral-800'
                  }`}
                  style={{ width: `${Math.round(i.progress * 100)}%` }}
                />
              </div>
              <span className="w-24 text-right">
                {i.status === 'done' && <span className="text-green-600">Saved ✓</span>}
                {i.status === 'uploading' && `${Math.round(i.progress * 100)}%`}
                {i.status === 'queued' && (
                  <span className="text-neutral-500">Waiting…</span>
                )}
                {i.status === 'error' && (
                  <button
                    className="text-red-600 underline"
                    onClick={() => uploadQueue.retry(i.id)}
                  >
                    Retry
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      {items.some((i) => i.error && i.status !== 'done') && (
        <div className="space-y-1">
          {items
            .filter((i) => i.error && i.status !== 'done')
            .map((i) => (
              <p key={i.id} className="text-xs text-neutral-400">
                {i.filename}: {i.error}
              </p>
            ))}
        </div>
      )}
    </div>
  );
}
