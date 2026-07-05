import type { Metadata } from "next";
import Container from "@/components/Container";
import Button from "@/components/Button";
import Reveal from "@/components/Reveal";

export const metadata: Metadata = {
  title: "How It Works — QR Code Guestbook for Any Event",
  description:
    "Create your event, print the QR cards, and let guests leave photos, videos and voice messages from their own phones. Revealed the morning after — no app required.",
  alternates: { canonical: "/how-it-works" },
};

const phases = [
  {
    label: "Before the day",
    items: [
      {
        title: "Create your event in minutes",
        body: "Names, date, and when you'd like the reveal — most couples choose 7am the morning after. That's it; there's nothing to configure and no hardware to arrange.",
      },
      {
        title: "Print your table cards",
        body: "We generate elegant, ready-to-print table cards and signage with your QR code — designed to sit beautifully next to fine stationery, not look like tech.",
      },
    ],
  },
  {
    label: "On the night",
    items: [
      {
        title: "Guests scan and contribute",
        body: "The camera opens straight in their browser — no app store, no account. They choose: take a photo, record a 15-second video, or leave a voice message with their name.",
      },
      {
        title: "Poor reception? Covered.",
        body: "Country venue with one bar of signal? Contributions are saved on the guest's phone the moment they're captured and upload automatically once they're back in range.",
      },
    ],
  },
  {
    label: "The morning after",
    items: [
      {
        title: "The reveal",
        body: "At your chosen time, the gallery unlocks: every photo, every video, every voice — with names attached, in one private place. Choose to peek early, or seal it for the full surprise.",
      },
      {
        title: "Keep it forever",
        body: "Download the complete archive in full quality whenever you like. Voice messages and videos play as elegant cards you can return to on every anniversary.",
      },
    ],
  },
];

export default function HowItWorksPage() {
  return (
    <main>
      <section className="py-16 md:py-20">
        <Container>
          <span className="inline-block rounded-full bg-blush px-4 py-1.5 text-sm font-semibold text-gold">✨ How it works</span>
          <h1 className="mt-3 max-w-2xl font-display font-bold tracking-tight text-5xl leading-[1.05] md:text-6xl">
            Effortless for guests. Unforgettable for you.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-stone">
            One QR code captures what a paper guestbook never could — the
            voices, the faces, the 11pm speeches from the people you love.
          </p>
        </Container>
      </section>

      {phases.map((phase, pi) => (
        <section key={phase.label} className="border-t border-ink/10 py-16">
          <Container className="grid gap-10 md:grid-cols-3">
            <Reveal>
              <p className="font-display font-bold tracking-tight text-3xl text-gradient inline-block">{phase.label}</p>
            </Reveal>
            <div className="space-y-10 md:col-span-2">
              {phase.items.map((item, i) => (
                <Reveal key={item.title} delay={i * 120}>
                  <h2 className="text-xl font-medium">
                    <span className="mr-3 font-display font-bold tracking-tight text-gold">
                      {String(pi * 2 + i + 1).padStart(2, "0")}
                    </span>
                    {item.title}
                  </h2>
                  <p className="mt-3 max-w-xl leading-relaxed text-stone">{item.body}</p>
                </Reveal>
              ))}
            </div>
          </Container>
        </section>
      ))}

      <section className="border-t border-ink/10 py-20 text-center">
        <Container>
          <h2 className="font-display font-bold tracking-tight text-4xl md:text-5xl">From $89, flat.</h2>
          <p className="mt-3 text-stone">One price per event — never per guest.</p>
          <div className="mt-8 flex justify-center gap-3">
            <Button href="/pricing" variant="gold">See pricing</Button>
            <Button href="/#waitlist" variant="outline">Get early access</Button>
          </div>
        </Container>
      </section>
    </main>
  );
}
