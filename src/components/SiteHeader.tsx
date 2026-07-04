import Link from "next/link";
import Container from "./Container";

const nav = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/audio-guestbook", label: "Audio guestbook" },
  { href: "/video-guestbook", label: "Video guestbook" },
  { href: "/pricing", label: "Pricing" },
];

export default function SiteHeader() {
  return (
    <header className="border-b border-ink/10">
      <Container className="flex h-16 items-center justify-between">
        <Link href="/" className="font-display text-2xl tracking-tight">
          The Guestbook
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-stone md:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="transition-colors hover:text-ink">
              {n.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/#waitlist"
          className="rounded-full bg-gold px-5 py-2 text-sm font-medium text-bone transition-colors hover:bg-gold/90"
        >
          Get early access
        </Link>
      </Container>
    </header>
  );
}
