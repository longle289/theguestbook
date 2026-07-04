import Link from "next/link";
import Container from "./Container";

export default function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-ink/5 bg-white py-14 text-sm text-stone">
      <Container className="grid gap-10 md:grid-cols-3">
        <div className="space-y-3">
          <p className="flex items-center gap-2">
            <span className="bg-gradient-brand inline-block h-5 w-5 rounded-full" />
            <span className="font-display text-lg font-bold text-ink">The Guestbook</span>
          </p>
          <p className="max-w-xs">
            Photos, videos &amp; voice messages from everyone who was there —
            revealed the morning after, kept forever.
          </p>
        </div>
        <div className="space-y-2">
          <p className="font-semibold text-ink">Explore</p>
          <ul className="space-y-1.5">
            <li><Link href="/how-it-works" className="hover:text-ink">How it works</Link></li>
            <li><Link href="/pricing" className="hover:text-ink">Pricing</Link></li>
            <li><Link href="/audio-guestbook" className="hover:text-ink">Audio guestbook</Link></li>
            <li><Link href="/video-guestbook" className="hover:text-ink">Video guestbook</Link></li>
          </ul>
        </div>
        <div className="space-y-2">
          <p className="font-semibold text-ink">Get in touch</p>
          <ul className="space-y-1.5">
            <li>hello@theguestbook.com.au</li>
            <li>
              <Link href="/#waitlist" className="hover:text-ink">
                Join the early-access list
              </Link>
            </li>
          </ul>
        </div>
      </Container>
      <Container className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-ink/5 pt-6 text-xs">
        <p>© 2026 The Guestbook · Made in Australia</p>
        <p>hello@theguestbook.com.au</p>
      </Container>
    </footer>
  );
}
