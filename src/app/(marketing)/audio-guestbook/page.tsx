import type { Metadata } from "next";
import Container from "@/components/Container";
import Button from "@/components/Button";
import FaqSection from "@/components/FaqSection";
import WaitlistForm from "@/components/WaitlistForm";

export const metadata: Metadata = {
  title: "Audio Guestbook Australia — Voice Messages via QR Code, From $89",
  description:
    "An audio guestbook your guests already know how to use: scan a QR code, leave a voice message — plus photos and video from the same code. Flat price per event, kept forever.",
  alternates: { canonical: "/audio-guestbook" },
};

const faqs = [
  {
    q: "What is an audio guestbook?",
    a: "An audio guestbook lets your wedding or event guests leave recorded voice messages instead of (or as well as) writing in a paper guestbook. With The Guestbook, guests scan a QR code on your table cards and record straight from their own phone — no hardware at the venue, nothing to set up.",
  },
  {
    q: "How much does an audio guestbook cost in Australia?",
    a: "The Guestbook starts at $89 flat per event, which includes unlimited voice messages and unlimited photos from every guest, with video available on Premium. One price no matter how many guests contribute.",
  },
  {
    q: "Do guests need to download an app?",
    a: "No. Guests scan the QR code on your table cards and the recorder opens straight in their browser. They tap once, speak, and they're done — it works on iPhone and Android.",
  },
  {
    q: "How long can each voice message be?",
    a: "Up to 60 seconds — long enough for a toast, short enough that everyone actually listens to them again.",
  },
  {
    q: "What happens if the venue has bad reception?",
    a: "Messages are saved on the guest's phone the instant they finish recording, and upload automatically when they're back in signal. Nothing is lost to a country venue's dead spots.",
  },
  {
    q: "Do we get to keep the recordings?",
    a: "Yes — every paid tier includes a full-quality download of everything, forever. Voice messages also live in your private online gallery as playable cards with each guest's name.",
  },
];

export default function AudioGuestbookPage() {
  return (
    <main>
      <section className="py-16 md:py-24">
        <Container className="max-w-3xl">
          <span className="inline-block rounded-full bg-blush px-4 py-1.5 text-sm font-semibold text-gold">🎙️ Audio guestbook</span>
          <h1 className="mt-3 font-display font-bold tracking-tight text-5xl leading-[1.05] md:text-6xl">
            Photos show you the day. Voices bring back the people.
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-stone">
            A wedding album shows you how it looked. An audio guestbook lets
            you hear it — the laugh mid-toast, the advice from your nan, the
            best mate who got emotional at 11pm. Guests scan a QR code on
            their table and leave a voice message from their own phone. Sixty
            seconds each, named, kept forever — from $89, flat.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button href="/#waitlist" variant="gold">Get early access</Button>
            <Button href="/how-it-works" variant="outline">How it works</Button>
          </div>
        </Container>
      </section>

      <section className="border-t border-ink/10 py-16">
        <Container className="grid gap-10 md:grid-cols-3">
          <div>
            <h2 className="text-lg font-medium">One tap to record</h2>
            <p className="mt-2 leading-relaxed text-stone">
              Guests scan, see your names, and tap record. A warm prompt —
              &ldquo;Say something to Sarah &amp; Tom&rdquo; — and sixty seconds
              to fill — from their seat, whenever the moment strikes.
            </p>
          </div>
          <div>
            <h2 className="text-lg font-medium">Every message, named</h2>
            <p className="mt-2 leading-relaxed text-stone">
              Each recording is saved with the guest&apos;s name, so years from
              now you&apos;ll know exactly whose laugh that is at the end of
              message forty-two.
            </p>
          </div>
          <div>
            <h2 className="text-lg font-medium">More than audio</h2>
            <p className="mt-2 leading-relaxed text-stone">
              The same QR code collects photos and 15-second videos too.
              One table card, the whole night — not a phone that only hears it.
            </p>
          </div>
        </Container>
      </section>

      <section className="border-t border-ink/10 py-16">
        <Container className="max-w-3xl text-center">
          <p className="font-display font-bold tracking-tight text-3xl leading-snug md:text-4xl">
            On your first anniversary, you won&apos;t re-read the guestbook.
            You&apos;ll <span className="text-gradient">press play</span>.
          </p>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-stone">
            Every message arrives at the morning-after reveal as a playable
            card with the guest&apos;s name — and the full set is yours to
            download in full quality, forever. The whole room can record at
            once — even the shy ones, who&apos;d rather whisper something
            lovely from their seat than perform it in front of a crowd.
          </p>
        </Container>
      </section>

      <FaqSection faqs={faqs} />

      <section className="py-16">
        <Container className="flex max-w-2xl flex-col items-center text-center">
          <h2 className="font-display font-bold tracking-tight text-4xl">Launching soon across Australia</h2>
          <p className="mt-3 max-w-md text-stone">
            Join the list for early access and founding-event pricing.
          </p>
          <div className="mt-7">
            <WaitlistForm source="audio-guestbook" />
          </div>
        </Container>
      </section>
    </main>
  );
}
