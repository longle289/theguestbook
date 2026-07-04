import type { Metadata } from 'next';
import PhotoCapture from './PhotoCapture';
import VideoCapture from './VideoCapture';
import AudioCapture from './AudioCapture';
import QueuePanel from './QueuePanel';

export const metadata: Metadata = {
  title: 'Capture spike — The Guestbook',
  robots: { index: false },
};

// Phase 0 risk spike: proves capture → persistent queue → resumable upload
// works on real devices (esp. iOS Safari) before anything else is built.
// This page is intentionally unstyled-utilitarian; the real guest experience
// gets the "Editorial Keepsake" treatment in Phase 2.

export default function SpikePage() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <header>
        <h1 className="text-xl font-semibold">Capture → upload spike</h1>
        <p className="text-sm text-neutral-500">
          Internal test page. Media queues locally (IndexedDB) and uploads with
          retry + resume. Toggle &ldquo;flaky network&rdquo; or use airplane mode
          to test resilience.
        </p>
      </header>

      <section className="rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="mb-3 font-medium">📷 Photo</h2>
        <PhotoCapture />
      </section>

      <section className="rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="mb-3 font-medium">🎬 Video (15s)</h2>
        <VideoCapture />
      </section>

      <section className="rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="mb-3 font-medium">🎙️ Voice message (60s)</h2>
        <AudioCapture />
      </section>

      <QueuePanel />
    </main>
  );
}
