import Link from "next/link";
import Container from "./Container";

export default function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-ink/10 py-12 text-sm text-stone">
      <Container className="grid gap-10 md:grid-cols-3">
        <div className="space-y-2">
          <p className="font-display text-xl text-ink">The Guestbook</p>
          <p className="max-w-xs">
            Photos, videos &amp; voice messages from everyone who was there —
            revealed the morning after, kept forever.
          </p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-ink">Explore</p>
          <ul className="space-y-1.5">
            <li><Link href="/how-it-works" className="hover:text-ink">How it works</Link></li>
            <li><Link href="/pricing" className="hover:text-ink">Pricing</Link></li>
            <li><Link href="/audio-guestbook" className="hover:text-ink">Audio guestbook</Link></li>
            <li><Link href="/video-guestbook" className="hover:text-ink">Video guestbook</Link></li>
          </ul>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-ink">Compare</p>
          <ul className="space-y-1.5">
            <li>
              <Link href="/vs/audio-guestbook-vs-phone-hire" className="hover:text-ink">
                Audio guestbook app vs phone hire
              </Link>
            </li>
          </ul>
        </div>
      </Container>
      <Container className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-6 text-xs">
        <p>© 2026 The Guestbook · Made in Australia</p>
        <p>hello@theguestbook.com.au</p>
      </Container>
    </footer>
  );
}
