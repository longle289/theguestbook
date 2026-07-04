import Link from "next/link";

const nav = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/audio-guestbook", label: "Audio guestbook" },
  { href: "/video-guestbook", label: "Video guestbook" },
  { href: "/pricing", label: "Pricing" },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-4 z-50 px-4">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between rounded-full border border-ink/5 bg-white/90 px-5 shadow-xl shadow-ink/5 backdrop-blur md:px-7">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="bg-gradient-brand inline-block h-6 w-6 shrink-0 rounded-full" />
          <span className="font-display text-base font-bold tracking-tight whitespace-nowrap md:text-lg">
            The Guestbook
          </span>
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-medium text-stone md:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="transition-colors hover:text-ink">
              {n.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/#waitlist"
          className="bg-gradient-brand shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold text-white shadow-md shadow-gold/25 transition-opacity hover:opacity-90 md:px-5 md:py-2.5 md:text-sm"
        >
          Get early access
        </Link>
      </div>
    </header>
  );
}
