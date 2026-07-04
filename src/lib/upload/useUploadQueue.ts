'use client';

import { useSyncExternalStore } from 'react';
import { uploadQueue } from './uploader';

export function useUploadQueue() {
  return useSyncExternalStore(
    uploadQueue.subscribe,
    uploadQueue.getSnapshot,
    uploadQueue.getServerSnapshot
  );
}
