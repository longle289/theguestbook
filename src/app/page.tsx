import Link from "next/link";
import Container from "@/components/Container";
import Button from "@/components/Button";
import Reveal from "@/components/Reveal";
import WaitlistForm from "@/components/WaitlistForm";
import { TIERS } from "@/lib/pricing";

/* --- The morning-after reveal: veiled cards settle into focus ---------- */

function VoiceCard() {
  const bars = [8, 16, 24, 14, 28, 20, 32, 18, 26, 12, 22, 10];
  return (
    <div className="rounded-2xl border border-ink/10 bg-white p-5 shadow-[0_12px_40px_-18px_rgba(26,26,23,0.25)]">
      <p className="text-xs uppercase tracking-[0.18em] text-stone">Voice message</p>
      <div className="mt-4 flex h-10 items-end gap-1">
        {bars.map((h, i) => (
          <span
            key={i}
            className={`w-1.5 rounded-full ${i < 7 ? "bg-gold" : "bg-blush"}`}
            style={{ height: `${h * 3}%` }}
          />
        ))}
      </div>
      <p className="mt-4 font-display text-lg italic">&ldquo;To Sarah &amp; Tom…&rdquo;</p>
      <p className="mt-1 text-xs text-stone">Aunty May · 0:37</p>
    </div>
  );
}

function PhotoCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-[0_12px_40px_-18px_rgba(26,26,23,0.25)]">
      <div className="aspect-[4/3] bg-[radial-gradient(120%_120%_at_20%_10%,#e8d6ce_0%,#a8b0a0_75%,#8a857c_100%)]" />
      <div className="flex items-center justify-between px-4 py-3">
        <p className="text-xs text-stone">Golden hour on the lawn</p>
        <p className="text-xs text-stone">9:42pm</p>
      </div>
    </div>
  );
}

function VideoCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-[0_12px_40px_-18px_rgba(26,26,23,0.25)]">
      <div className="relative aspect-video bg-[linear-gradient(135deg,#1a1a17_0%,#8a857c_120%)]">
        <span className="absolute inset-0 m-auto flex h-11 w-11 items-center justify-center rounded-full bg-bone/90 text-ink">
          ▶
        </span>
      </div>
      <div className="px-4 py-3">
        <p className="text-xs text-stone">The best man&apos;s 15 seconds · 11:04pm</p>
      </div>
    </div>
  );
}

function NoteCard() {
  return (
    <div className="rounded-2xl border border-gold/40 bg-bone p-5 shadow-[0_12px_40px_-18px_rgba(184,152,90,0.4)]">
      <p className="font-display text-xl italic leading-snug">
        No peeking until morning —<br />it&apos;s worth the wait.
      </p>
      <p className="mt-3 text-xs uppercase tracking-[0.18em] text-gold">
        Gallery reveals 7:00am
      </p>
    </div>
  );
}

function RevealHero() {
  return (
    <div className="relative grid grid-cols-2 gap-4 sm:gap-5">
      <div className="unveil rotate-[-2deg]" style={{ "--unveil-delay": "200ms" } as React.CSSProperties}>
        <PhotoCard />
      </div>
      <div className="unveil mt-8 rotate-[1.5deg]" style={{ "--unveil-delay": "650ms" } as React.CSSProperties}>
        <VoiceCard />
      </div>
      <div className="unveil rotate-[1deg]" style={{ "--unveil-delay": "1100ms" } as React.CSSProperties}>
        <NoteCard />
      </div>
      <div className="unveil -mt-6 rotate-[-1.5deg]" style={{ "--unveil-delay": "1550ms" } as React.CSSProperties}>
        <VideoCard />
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------- */

const steps = [
  {
    n: "01",
    title: "Create your event",
    body: "Set the date, the names, and the reveal time. We generate your QR code and beautifully designed table cards, ready to print.",
  },
  {
    n: "02",
    title: "Guests scan & leave a memory",
    body: "No app, no sign-up. The camera opens in their browser — a photo, a 15-second video, or a voice message, in three taps.",
  },
  {
    n: "03",
    title: "The morning-after reveal",
    body: "While you sleep, everything gathers in one place. You wake up to every voice, face and moment from the night before.",
  },
];

export default function Home() {
  return (
    <main>
      {/* Hero */}
      <section className="overflow-hidden py-16 md:py-24">
        <Container className="grid items-center gap-14 md:grid-cols-2">
          <div>
            <p className="font-display text-lg italic text-gold">
              For weddings, and every gathering worth keeping
            </p>
            <h1 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight md:text-6xl">
              The classic guestbook, reinvented.
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-stone">
              Guests scan a QR code — no app to download — and leave photos,
              videos and voice messages. Everything is revealed the morning
              after, and kept forever.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button href="/#waitlist" variant="gold">Get early access</Button>
              <Button href="/how-it-works" variant="outline">How it works</Button>
            </div>
            <p className="mt-6 text-sm text-stone">
              From $89 per event — not per guest. No phone to hire, nothing to return.
            </p>
          </div>
          <RevealHero />
        </Container>
      </section>

      {/* How it works */}
      <section className="border-t border-ink/10 py-20">
        <Container>
          <Reveal>
            <h2 className="font-display text-4xl md:text-5xl">
              Three taps for them.<br />
              <span className="italic text-stone">A lifetime for you.</span>
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {steps.map((s, i) => (
              <Reveal key={s.n} delay={i * 150}>
                <p className="font-display text-lg text-gold">{s.n}</p>
                <h3 className="mt-2 text-lg font-medium">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-stone">{s.body}</p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* Price wedge */}
      <section className="border-t border-ink/10 py-20">
        <Container className="max-w-4xl text-center">
          <Reveal>
            <p className="font-display text-3xl leading-snug md:text-5xl">
              Hiring an audio guestbook phone costs{" "}
              <span className="italic text-stone">$300 or more</span> — for
              voices only, on a telephone you give back.
            </p>
            <p className="mt-6 font-display text-3xl md:text-5xl">
              The Guestbook is <span className="text-gold">$89</span>, adds
              photos and video, and is yours to keep.
            </p>
            <div className="mt-9">
              <Button href="/vs/audio-guestbook-vs-phone-hire" variant="outline">
                See the full comparison
              </Button>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* Pricing teaser */}
      <section className="border-t border-ink/10 py-20">
        <Container>
          <Reveal>
            <h2 className="font-display text-4xl md:text-5xl">
              One flat price per event.
            </h2>
            <p className="mt-3 text-stone">
              Never per guest — invite everyone. Afterpay available.
            </p>
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TIERS.map((t, i) => (
              <Reveal key={t.name} delay={i * 100}>
                <div
                  className={`h-full rounded-2xl border p-6 ${
                    t.highlight
                      ? "border-gold bg-white shadow-[0_16px_50px_-24px_rgba(184,152,90,0.5)]"
                      : "border-ink/10 bg-white"
                  }`}
                >
                  <p className="font-medium">{t.name}</p>
                  <p className="mt-2 font-display text-4xl">
                    {t.price === 0 ? "Free" : `$${t.price}`}
                  </p>
                  <p className="mt-2 text-sm text-stone">{t.blurb}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-8">
            <Link href="/pricing" className="text-sm underline underline-offset-4 hover:text-gold">
              Full pricing details →
            </Link>
          </div>
        </Container>
      </section>

      {/* Waitlist */}
      <section id="waitlist" className="border-t border-ink/10 py-24">
        <Container className="max-w-2xl text-center">
          <Reveal>
            <p className="font-display text-lg italic text-gold">Launching soon, Australia-wide</p>
            <h2 className="mt-3 font-display text-4xl md:text-5xl">
              Be first through the door.
            </h2>
            <p className="mx-auto mt-4 max-w-md text-stone">
              Join the list for early access and founding-event pricing.
              We&apos;ll only email you about the launch.
            </p>
            <div className="mt-8 flex justify-center">
              <WaitlistForm source="homepage" />
            </div>
          </Reveal>
        </Container>
      </section>
    </main>
  );
}
