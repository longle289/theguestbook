import type { Metadata } from "next";
import Container from "@/components/Container";
import Button from "@/components/Button";
import FaqSection from "@/components/FaqSection";
import WaitlistForm from "@/components/WaitlistForm";
import { TIERS } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Pricing — One Flat Price Per Event",
  description:
    "The Guestbook costs from $89 per event — never per guest. Every photo, video and voice message from your event, gathered in one private gallery and revealed the morning after.",
  alternates: { canonical: "/pricing" },
};

const faqs = [
  {
    q: "Is it really one price for the whole event?",
    a: "Yes. Every tier is a single flat price per event, no matter how many guests contribute. Per-guest pricing punishes you for having a big celebration — we don't do it.",
  },
  {
    q: "What does The Guestbook replace?",
    a: "The disposable cameras on every table, the photo-sharing app only half your guests set up, and the week you'd spend chasing photos in the group chat afterwards. One QR code collects photos, videos and voice messages from everyone — automatically, in one private gallery.",
  },
  {
    q: "Can I pay with Afterpay?",
    a: "Yes — at launch we'll support card payments and Afterpay through Stripe.",
  },
  {
    q: "What happens when my gallery period ends?",
    a: "You can download your complete archive — every photo, video and voice message in full quality — at any time on any paid tier, so your memories are never locked in. Keepsake galleries stay online for 5 years and renew free.",
  },
  {
    q: "Do my guests pay anything or need an account?",
    a: "Never. Guests scan the QR code and contribute straight from their phone's browser — no app, no sign-up, no cost to them.",
  },
];

export default function PricingPage() {
  return (
    <main>
      <section className="py-16 md:py-20">
        <Container>
          <span className="inline-block rounded-full bg-blush px-4 py-1.5 text-sm font-semibold text-gold">💸 Pricing</span>
          <h1 className="mt-3 max-w-2xl font-display font-bold tracking-tight text-5xl leading-[1.05] md:text-6xl">
            One flat price per event. Never per guest.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-stone">
            Invite everyone. Every tier includes the no-app QR experience your
            guests will actually use.
          </p>
        </Container>
      </section>

      <section className="pb-8">
        <Container className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {TIERS.map((t) => (
            <div
              key={t.name}
              className={`flex h-full flex-col rounded-2xl border p-7 ${
                t.highlight
                  ? "border-2 border-gold bg-white shadow-[0_20px_60px_-24px_rgba(232,70,124,0.45)]"
                  : "border-ink/10 bg-white"
              }`}
            >
              {t.highlight && (
                <p className="mb-3 text-xs font-medium uppercase tracking-[0.18em] text-gold">
                  Most loved
                </p>
              )}
              <h2 className="text-lg font-medium">{t.name}</h2>
              <p className="mt-3 font-display font-bold tracking-tight text-5xl">
                {t.price === 0 ? "Free" : `$${t.price}`}
              </p>
              <p className="mt-1 text-xs text-stone">
                {t.price === 0 ? "one small event" : "AUD, per event"}
              </p>
              <p className="mt-4 text-sm text-stone">{t.blurb}</p>
              <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                {t.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span className="text-gold">✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-7">
                <Button
                  href="/#waitlist"
                  variant={t.highlight ? "gold" : "outline"}
                  className="w-full text-center"
                >
                  Get early access
                </Button>
              </div>
            </div>
          ))}
        </Container>
      </section>

      <section className="py-12">
        <Container className="max-w-3xl rounded-2xl border border-ink/10 bg-white p-8 text-center">
          <p className="font-display font-bold tracking-tight text-2xl md:text-3xl">
            Less than a round of{" "}
            <span className="text-gradient">disposable cameras</span> for your
            tables — with video and voices too, and nothing to develop.
          </p>
          <div className="mt-6">
            <Button href="/how-it-works" variant="outline">
              See how it works
            </Button>
          </div>
        </Container>
      </section>

      <FaqSection faqs={faqs} />

      <section className="py-16">
        <Container className="flex max-w-2xl flex-col items-center text-center">
          <h2 className="font-display font-bold tracking-tight text-4xl">Founding-event pricing</h2>
          <p className="mt-3 max-w-md text-stone">
            Early-access couples lock in launch pricing for their event.
          </p>
          <div className="mt-7">
            <WaitlistForm source="pricing" />
          </div>
        </Container>
      </section>
    </main>
  );
}
