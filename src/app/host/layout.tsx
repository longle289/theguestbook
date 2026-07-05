import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Host dashboard", template: "%s | The Guestbook" },
  robots: { index: false },
};

// Minimal host chrome — calm and separate from the marketing site.
// Dev-only until Supabase Auth: anyone on localhost is "the host".

export default function HostLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-ink/5 bg-white">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-6">
          <Link href="/host" className="flex items-center gap-2.5">
            <span className="bg-gradient-brand inline-block h-5 w-5 rounded-full" />
            <span className="font-display text-base font-bold tracking-tight">
              The Guestbook
            </span>
            <span className="rounded-full bg-blush px-2.5 py-0.5 text-[11px] font-semibold text-gold">
              Host
            </span>
          </Link>
          <Link href="/" className="text-sm text-stone hover:text-ink">
            ← Back to site
          </Link>
        </div>
      </header>
      <div className="flex-1 bg-bone">{children}</div>
    </>
  );
}
