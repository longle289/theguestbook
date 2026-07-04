'use client';

import { useEffect, useRef, useState } from 'react';
import { uploadQueue } from '@/lib/upload/uploader';

// Photos use <input type="file"> rather than getUserMedia: it opens the
// native camera at full sensor resolution and behaves consistently on iOS.
// Note: iPhones may hand us HEIC — display/normalisation is a server
// concern (Phase 2); the spike just needs it uploaded intact.

export default function PhotoCapture() {
  const cameraRef = useRef<HTMLInputElement>(null);
  const libraryRef = useRef<HTMLInputElement>(null);
  const [thumbs, setThumbs] = useState<string[]>([]);

  useEffect(() => {
    return () => thumbs.forEach((t) => URL.revokeObjectURL(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onFiles(files: FileList | null) {
    if (!files) return;
    for (const file of Array.from(files)) {
      await uploadQueue.enqueue(file, 'photo', file.name || `photo-${Date.now()}.jpg`);
      setThumbs((t) => [...t.slice(-7), URL.createObjectURL(file)]);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
          onClick={() => cameraRef.current?.click()}
        >
          Take a photo
        </button>
        <button
          className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100"
          onClick={() => libraryRef.current?.click()}
        >
          Choose from library
        </button>
      </div>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => onFiles(e.target.files)}
      />
      <input
        ref={libraryRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => onFiles(e.target.files)}
      />
      {thumbs.length > 0 && (
        <div className="flex gap-2">
          {thumbs.map((t) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={t} src={t} alt="" className="h-14 w-14 rounded object-cover" />
          ))}
        </div>
      )}
    </div>
  );
}
