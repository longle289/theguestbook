// IndexedDB-backed queue for captured media awaiting upload.
// Media is persisted locally the instant it's captured so a dropped
// connection or page reload never loses a guest's contribution.
// iOS caveat: Safari may evict this storage after ~7 days of inactivity
// for non-installed web apps — the queue is a resilience buffer, not
// long-term storage. Uploads must be driven while the page is open.

export type UploadKind = 'photo' | 'video' | 'audio';
export type UploadStatus = 'queued' | 'uploading' | 'done' | 'error';

export interface UploadSession {
  uploadId: string;
  key: string;
  mode: 'local' | 'r2';
  partSize: number;
  single: boolean;
  /** Presigned PUT URL when mode=r2 and single=true */
  url?: string;
  completedParts: { partNumber: number; etag?: string }[];
}

export interface QueuedUpload {
  id: string;
  kind: UploadKind;
  filename: string;
  mime: string;
  size: number;
  /** Event + guest attribution (guest capture flow; absent on the spike page) */
  eventId?: string;
  guestName?: string;
  /** Tiny data-URL preview for the "your memories" strip (photos only) */
  thumb?: string;
  /** Cleared once the upload completes to free space */
  blob: Blob | null;
  status: UploadStatus;
  /** 0..1 */
  progress: number;
  error?: string;
  session?: UploadSession;
  createdAt: number;
}

const DB_NAME = 'guestbook-uploads';
const STORE = 'uploads';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const r = fn(t.objectStore(STORE));
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
        t.oncomplete = () => db.close();
      })
  );
}

export const uploadStore = {
  put: (item: QueuedUpload) => tx('readwrite', (s) => s.put(item)),
  get: (id: string) => tx<QueuedUpload | undefined>('readonly', (s) => s.get(id)),
  all: () => tx<QueuedUpload[]>('readonly', (s) => s.getAll()),
  remove: (id: string) => tx('readwrite', (s) => s.delete(id)),
};
