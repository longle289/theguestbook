import Link from 'next/link';

// Placeholder — the "Editorial Keepsake" homepage with the morning-after
// reveal hero lands in Phase 1.

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-3xl font-semibold tracking-tight">The Guestbook</h1>
      <p className="max-w-md text-center text-neutral-500">
        Photos, videos &amp; voice messages from everyone who was there —
        revealed the morning after, kept forever.
      </p>
      <Link href="/spike" className="text-sm underline underline-offset-4">
        Phase 0 capture spike →
      </Link>
    </main>
  );
}
