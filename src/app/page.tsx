import Link from "next/link";
import Container from "@/components/Container";
import Button from "@/components/Button";
import Reveal from "@/components/Reveal";
import RotatingWord from "@/components/RotatingWord";
import WaitlistForm from "@/components/WaitlistForm";
import { TIERS } from "@/lib/pricing";

/* --- The morning-after reveal: veiled cards settle into focus ---------- */

function VoiceCard() {
  const bars = [8, 16, 24, 14, 28, 20, 32, 18, 26, 12, 22, 10];
  return (
    <div className="rounded-3xl border border-ink/5 bg-white p-5 shadow-[0_16px_50px_-20px_rgba(23,22,28,0.25)]">
      <span className="inline-block rounded-full bg-blush px-3 py-1 text-xs font-semibold text-gold">
        🎙️ Voice message
      </span>
      <div className="mt-4 flex h-10 items-end gap-1">
        {bars.map((h, i) => (
          <span
            key={i}
            className={`w-1.5 rounded-full ${i < 7 ? "bg-gradient-brand" : "bg-blush"}`}
            style={{ height: `${h * 3}%` }}
          />
        ))}
      </div>
      <p className="mt-4 font-display text-lg font-semibold">&ldquo;To Sarah &amp; Tom…&rdquo;</p>
      <p className="mt-1 text-xs text-stone">Aunty May · 0:37</p>
    </div>
  );
}

function PhotoCard() {
  return (
    <div className="overflow-hidden rounded-3xl border border-ink/5 bg-white shadow-[0_16px_50px_-20px_rgba(23,22,28,0.25)]">
      <div className="aspect-[4/3] bg-[radial-gradient(120%_120%_at_20%_10%,#fdeaf2_0%,#f9b8d0_60%,#f59e0b_130%)]" />
      <div className="flex items-center justify-between px-4 py-3">
        <p className="text-xs font-medium">📷 Golden hour on the lawn</p>
        <p className="text-xs text-stone">9:42pm</p>
      </div>
    </div>
  );
}

function VideoCard() {
  return (
    <div className="overflow-hidden rounded-3xl border border-ink/5 bg-white shadow-[0_16px_50px_-20px_rgba(23,22,28,0.25)]">
      <div className="relative aspect-video bg-[linear-gradient(135deg,#17161c_0%,#5b4a6b_120%)]">
        <span className="bg-gradient-brand absolute inset-0 m-auto flex h-11 w-11 items-center justify-center rounded-full text-white shadow-lg">
          ▶
        </span>
      </div>
      <div className="px-4 py-3">
        <p className="text-xs font-medium">🎬 The best man&apos;s 15 seconds · 11:04pm</p>
      </div>
    </div>
  );
}

function NoteCard() {
  return (
    <div className="rounded-3xl bg-ink p-5 text-white shadow-[0_16px_50px_-20px_rgba(23,22,28,0.5)]">
      <p className="font-display text-xl font-semibold leading-snug">
        No peeking until morning — it&apos;s worth the wait. 🌙
      </p>
      <p className="text-gradient mt-3 text-xs font-bold uppercase tracking-wide">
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

function Sprinkles() {
  const dots = [
    { top: "8%", left: "4%", w: 70, h: 22, bg: "#fdeaf2", r: "-20deg" },
    { top: "20%", left: "92%", w: 56, h: 18, bg: "#fff1e2", r: "30deg" },
    { top: "70%", left: "2%", w: 48, h: 16, bg: "#fff1e2", r: "15deg" },
    { top: "85%", left: "88%", w: 76, h: 24, bg: "#fdeaf2", r: "-25deg" },
    { top: "45%", left: "96%", w: 36, h: 12, bg: "#fdeaf2", r: "60deg" },
    { top: "5%", left: "55%", w: 44, h: 14, bg: "#fff1e2", r: "45deg" },
  ];
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      {dots.map((d, i) => (
        <span
          key={i}
          className="sprinkle"
          style={{
            top: d.top,
            left: d.left,
            width: d.w,
            height: d.h,
            background: d.bg,
            transform: `rotate(${d.r})`,
          }}
        />
      ))}
    </div>
  );
}

/* ----------------------------------------------------------------------- */

const checks = [
  "No app downloads for guests",
  "Photos, videos & voice messages",
  "Revealed the morning after",
];

const steps = [
  {
    n: "1",
    title: "Create your event",
    body: "Set the date, the names, and the reveal time. We generate your QR code and beautifully designed table cards, ready to print.",
  },
  {
    n: "2",
    title: "Guests scan & leave a memory",
    body: "No app, no sign-up. The camera opens in their browser — a photo, a 15-second video, or a voice message, in three taps.",
  },
  {
    n: "3",
    title: "The morning-after reveal",
    body: "While you sleep, everything gathers in one place. You wake up to every voice, face and moment from the night before.",
  },
];

export default function Home() {
  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden py-16 md:py-24">
        <Sprinkles />
        <Container className="relative grid items-center gap-14 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-white px-4 py-1.5 text-sm font-medium shadow-sm">
              New ✨ <span className="text-gradient font-semibold">The morning-after reveal</span>
            </span>
            <h1 className="mt-6 font-display text-5xl font-bold leading-[1.05] tracking-tight md:text-6xl">
              The digital guestbook for{" "}
              <RotatingWord
                words={["weddings", "birthdays", "engagements", "baby showers", "every event"]}
              />
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-stone">
              Guests scan a QR code and leave photos, videos and voice
              messages. Everything is revealed the morning after — and kept
              forever.
            </p>
            <ul className="mt-7 space-y-2.5">
              {checks.map((c) => (
                <li key={c} className="flex items-center gap-2.5 text-sm font-medium">
                  <span className="bg-gradient-brand flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] text-white">
                    ✓
                  </span>
                  {c}
                </li>
              ))}
            </ul>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Button href="/#waitlist">Get early access →</Button>
              <Button href="/how-it-works" variant="outline">How it works</Button>
            </div>
            <p className="mt-6 text-sm text-stone">
              <span className="text-gold">★★★★★</span> From $89 flat per event —
              not per guest. Nothing for anyone to download.
            </p>
          </div>
          <RevealHero />
        </Container>
      </section>

      {/* How it works */}
      <section className="bg-blush/40 py-20">
        <Container>
          <Reveal>
            <h2 className="font-display text-4xl font-bold tracking-tight md:text-5xl">
              Three taps for them.{" "}
              <span className="text-gradient">A lifetime for you.</span>
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <Reveal key={s.n} delay={i * 150}>
                <div className="h-full rounded-3xl border border-ink/5 bg-white p-7 shadow-sm">
                  <span className="bg-gradient-brand flex h-9 w-9 items-center justify-center rounded-full font-display text-sm font-bold text-white">
                    {s.n}
                  </span>
                  <h3 className="mt-4 font-display text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-stone">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* The problem — scattered memories */}
      <section className="py-20">
        <Container className="max-w-4xl text-center">
          <Reveal>
            <p className="font-display text-3xl font-bold leading-snug tracking-tight md:text-5xl">
              Your photographer can&apos;t be everywhere. The best moments end
              up <span className="text-gradient">trapped in 100 camera rolls.</span>
            </p>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-stone">
              The group-chat beg for photos. The hashtag nobody used. The
              shared album half your guests never opened. One QR code replaces
              all of it — every photo, video and voice message lands in your
              private gallery automatically, and reveals the morning after.
            </p>
            <div className="mt-9">
              <Button href="/how-it-works" variant="outline">
                See how it works
              </Button>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* Pricing teaser */}
      <section className="bg-sage/40 py-20">
        <Container>
          <Reveal>
            <h2 className="font-display text-4xl font-bold tracking-tight md:text-5xl">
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
                  className={`h-full rounded-3xl bg-white p-6 ${
                    t.highlight
                      ? "border-2 border-gold shadow-[0_20px_60px_-24px_rgba(232,70,124,0.45)]"
                      : "border border-ink/5 shadow-sm"
                  }`}
                >
                  <p className="font-semibold">{t.name}</p>
                  <p className="mt-2 font-display text-4xl font-bold">
                    {t.price === 0 ? "Free" : `$${t.price}`}
                  </p>
                  <p className="mt-2 text-sm text-stone">{t.blurb}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-8">
            <Link href="/pricing" className="text-sm font-semibold underline underline-offset-4 hover:text-gold">
              Full pricing details →
            </Link>
          </div>
        </Container>
      </section>

      {/* Waitlist */}
      <section id="waitlist" className="py-24">
        <Container className="max-w-3xl">
          <Reveal>
            <div className="bg-gradient-brand rounded-[2.5rem] p-10 text-center text-white md:p-14">
              <p className="text-sm font-semibold uppercase tracking-wide opacity-90">
                Launching soon, Australia-wide
              </p>
              <h2 className="mt-3 font-display text-4xl font-bold md:text-5xl">
                Be first through the door.
              </h2>
              <p className="mx-auto mt-4 max-w-md opacity-90">
                Join the list for early access and founding-event pricing.
                We&apos;ll only email you about the launch.
              </p>
              <div className="mt-8 flex justify-center">
                <WaitlistForm source="homepage" onGradient />
              </div>
            </div>
          </Reveal>
        </Container>
      </section>
    </main>
  );
}
