// Foreground-first resumable upload manager.
//
// Design constraints (see BUILD_PLAN.md → "iOS reality"):
//  - No Background Sync on iOS Safari, so uploads run while the page is
//    open, with aggressive retry + exponential backoff while online.
//  - Files > partSize upload in resumable parts; a retry resumes from the
//    last completed part rather than restarting.
//  - Media goes direct to storage via presigned URLs in r2 mode (never
//    proxied through the app server); local mode hits our dev API routes.
//  - A "flaky network" simulator randomly fails requests to prove the
//    retry/resume path works.

import { uploadStore, type QueuedUpload, type UploadKind } from './db';

class FatalUploadError extends Error {}

type CreateSessionResponse = {
  uploadId: string;
  key: string;
  mode: 'local' | 'r2';
  partSize: number;
  single: boolean;
  url?: string;
};

type Listener = () => void;

const EMPTY: QueuedUpload[] = [];

class UploadQueue {
  private items: QueuedUpload[] = EMPTY;
  private listeners = new Set<Listener>();
  private pumping = false;
  private initialized = false;
  /** Simulated failure rate (0 disables). Toggled from the spike UI. */
  flakyRate = 0;

  async init() {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;
    const stored = await uploadStore.all();
    this.items = stored
      .map((i) =>
        i.status === 'uploading' ? { ...i, status: 'queued' as const } : i
      )
      .sort((a, b) => a.createdAt - b.createdAt);
    this.emit();
    window.addEventListener('online', () => this.pump());
    this.pump();
  }

  subscribe = (cb: Listener) => {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  };

  getSnapshot = () => this.items;
  getServerSnapshot = () => EMPTY;

  private emit() {
    for (const cb of this.listeners) cb();
  }

  async enqueue(
    blob: Blob,
    kind: UploadKind,
    filename: string,
    meta?: { eventId?: string; guestName?: string; thumb?: string }
  ) {
    const item: QueuedUpload = {
      id: crypto.randomUUID(),
      kind,
      filename,
      mime: blob.type || 'application/octet-stream',
      size: blob.size,
      eventId: meta?.eventId,
      guestName: meta?.guestName,
      thumb: meta?.thumb,
      blob,
      status: 'queued',
      progress: 0,
      createdAt: Date.now(),
    };
    await uploadStore.put(item);
    this.items = [...this.items, item];
    this.emit();
    this.pump();
  }

  async retry(id: string) {
    await this.update(id, { status: 'queued', error: undefined });
    this.pump();
  }

  async remove(id: string) {
    await uploadStore.remove(id);
    this.items = this.items.filter((i) => i.id !== id);
    this.emit();
  }

  /** Persisted update (status/session changes). */
  private async update(id: string, patch: Partial<QueuedUpload>) {
    const current = this.items.find((i) => i.id === id);
    if (!current) return;
    const merged = { ...current, ...patch };
    this.items = this.items.map((i) => (i.id === id ? merged : i));
    this.emit();
    await uploadStore.put(merged);
  }

  /** Memory-only progress tick — avoids rewriting large blobs to IndexedDB. */
  private setProgress(id: string, progress: number) {
    this.items = this.items.map((i) =>
      i.id === id ? { ...i, progress: Math.min(1, progress) } : i
    );
    this.emit();
  }

  get hasPending() {
    return this.items.some((i) => i.status === 'queued' || i.status === 'uploading');
  }

  private async pump() {
    if (this.pumping || typeof window === 'undefined') return;
    this.pumping = true;
    let attempt = 0;
    try {
      while (navigator.onLine) {
        const next = this.items.find((i) => i.status === 'queued');
        if (!next) break;
        try {
          await this.process(next);
          attempt = 0;
        } catch (err) {
          if (err instanceof FatalUploadError) {
            await this.update(next.id, { status: 'error', error: err.message });
            continue;
          }
          attempt++;
          const delay = Math.min(30_000, 1000 * 2 ** attempt);
          await this.update(next.id, {
            status: 'queued',
            error: `${err instanceof Error ? err.message : err} — retrying in ${Math.round(delay / 1000)}s`,
          });
          await new Promise((r) => setTimeout(r, delay));
        }
      }
    } finally {
      this.pumping = false;
    }
  }

  private async process(item: QueuedUpload) {
    await this.update(item.id, { status: 'uploading', error: undefined });
    const fresh = this.items.find((i) => i.id === item.id)!;
    const blob =
      fresh.blob ?? (await uploadStore.get(item.id))?.blob ?? null;
    if (!blob) throw new FatalUploadError('Media data missing from local storage');

    let session = fresh.session;
    if (!session) {
      const res = await this.fetchJson<CreateSessionResponse>('/api/uploads', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          kind: fresh.kind,
          filename: fresh.filename,
          mime: fresh.mime,
          size: fresh.size,
        }),
      });
      session = { ...res, completedParts: [] };
      await this.update(item.id, { session });
    }

    if (session.single) {
      const target =
        session.mode === 'r2'
          ? session.url!
          : `/api/uploads/${session.uploadId}/parts/1`;
      await this.putWithProgress(target, blob, fresh.mime, (f) =>
        this.setProgress(item.id, f)
      );
    } else {
      const partCount = Math.ceil(fresh.size / session.partSize);
      for (let p = 1; p <= partCount; p++) {
        if (session.completedParts.some((c) => c.partNumber === p)) continue;
        const chunk = blob.slice(
          (p - 1) * session.partSize,
          Math.min(p * session.partSize, fresh.size)
        );
        let etag: string | undefined;
        if (session.mode === 'r2') {
          const { url } = await this.fetchJson<{ url: string }>(
            `/api/uploads/${encodeURIComponent(session.uploadId)}/parts/${p}?key=${encodeURIComponent(session.key)}`
          );
          etag = await this.putWithProgress(url, chunk, fresh.mime, (f) =>
            this.setProgress(item.id, (p - 1 + f) / partCount)
          );
        } else {
          await this.putWithProgress(
            `/api/uploads/${session.uploadId}/parts/${p}`,
            chunk,
            fresh.mime,
            (f) => this.setProgress(item.id, (p - 1 + f) / partCount)
          );
        }
        session = {
          ...session,
          completedParts: [...session.completedParts, { partNumber: p, etag }],
        };
        await this.update(item.id, { session, progress: p / partCount });
      }
    }

    await this.fetchJson(
      `/api/uploads/${encodeURIComponent(session.uploadId)}/complete`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: session.mode,
          key: session.key,
          mime: fresh.mime,
          single: session.single,
          parts: session.completedParts,
          kind: fresh.kind,
          size: fresh.size,
          eventId: fresh.eventId,
          guestName: fresh.guestName,
        }),
      }
    );

    await this.update(item.id, { status: 'done', progress: 1, blob: null });
  }

  private maybeSimulateFailure() {
    if (this.flakyRate > 0 && Math.random() < this.flakyRate) {
      throw new Error('Simulated network failure');
    }
  }

  private async fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
    this.maybeSimulateFailure();
    let res: Response;
    try {
      res = await fetch(url, init);
    } catch {
      throw new Error('Network request failed');
    }
    if (res.status >= 400 && res.status < 500) {
      const body = await res.text().catch(() => '');
      throw new FatalUploadError(`Rejected (${res.status}): ${body.slice(0, 200)}`);
    }
    if (!res.ok) throw new Error(`Server error (${res.status})`);
    return (await res.json()) as T;
  }

  private putWithProgress(
    url: string,
    body: Blob,
    mime: string,
    onProgress: (fraction: number) => void
  ): Promise<string | undefined> {
    this.maybeSimulateFailure();
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', url);
      if (mime) xhr.setRequestHeader('content-type', mime);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress(e.loaded / e.total);
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          // R2 needs ExposeHeaders: ["ETag"] in bucket CORS for this read.
          resolve(xhr.getResponseHeader('ETag')?.replaceAll('"', '') ?? undefined);
        } else if (xhr.status >= 400 && xhr.status < 500) {
          reject(new FatalUploadError(`Upload rejected (${xhr.status})`));
        } else {
          reject(new Error(`Upload failed (${xhr.status})`));
        }
      };
      xhr.onerror = () => reject(new Error('Network error during upload'));
      xhr.send(body);
    });
  }
}

export const uploadQueue = new UploadQueue();

// Dev/testing hook so the pipeline can be exercised without a camera.
if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  (window as unknown as Record<string, unknown>).__uploadQueue = uploadQueue;
}
