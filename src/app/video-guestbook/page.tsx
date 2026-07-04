import type { Metadata } from "next";
import Container from "@/components/Container";
import Button from "@/components/Button";
import FaqSection from "@/components/FaqSection";
import WaitlistForm from "@/components/WaitlistForm";

export const metadata: Metadata = {
  title: "Video Guest Book — 15-Second Messages From Every Guest",
  description:
    "A video guest book with no camera crew and no app. Guests scan a QR code and record 15-second video messages, revealed the morning after your wedding or event.",
  alternates: { canonical: "/video-guestbook" },
};

const faqs = [
  {
    q: "What is a video guest book?",
    a: "A video guest book collects short video messages from your guests during a wedding or event — like a guestbook you can watch. With The Guestbook, guests scan a QR code and record up to 15 seconds straight from their phone's browser, no app or camera crew needed.",
  },
  {
    q: "Why only 15 seconds per video?",
    a: "Fifteen seconds is the sweet spot: long enough for a toast, a dance-floor cameo or a heartfelt message, short enough that you'll genuinely watch all eighty of them — more than once.",
  },
  {
    q: "Do guests need to download anything?",
    a: "No. The recorder opens in the browser on iPhone and Android. Scan, tap record, done.",
  },
  {
    q: "Will videos from iPhones play for everyone?",
    a: "Yes — every video is processed after upload so it plays perfectly in your gallery on any device, regardless of which phone recorded it.",
  },
  {
    q: "Can we get the videos in one place afterwards?",
    a: "They arrive in your private gallery at the morning-after reveal, each as a playable card with the guest's name — and you can download the complete set in full quality to keep.",
  },
  {
    q: "How much does a video guest book cost?",
    a: "Video is included in our Premium tier at $149 flat per event — alongside unlimited photos and voice messages. Compare that with hiring a videographer for guest messages, or a $300+ audio-only phone hire.",
  },
];

export default function VideoGuestbookPage() {
  return (
    <main>
      <section className="py-16 md:py-24">
        <Container className="max-w-3xl">
          <span className="inline-block rounded-full bg-blush px-4 py-1.5 text-sm font-semibold text-gold">🎬 Video guest book</span>
          <h1 className="mt-3 font-display font-bold tracking-tight text-5xl leading-[1.05] md:text-6xl">
            The guestbook you can watch.
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-stone">
            The best man mid-speech. Your grandmother blowing a kiss. The dance
            floor at 11pm. A video guest book captures fifteen-second messages
            from everyone who was there — recorded on their own phones, no
            camera crew, no app, gathered into one private gallery and revealed
            the morning after.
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
            <h2 className="text-lg font-medium">Fifteen perfect seconds</h2>
            <p className="mt-2 leading-relaxed text-stone">
              A gentle countdown, one take or ten — guests preview their clip
              and only add it when they&apos;re happy. The length keeps every
              message watchable, and rewatchable.
            </p>
          </div>
          <div>
            <h2 className="text-lg font-medium">Plays anywhere, forever</h2>
            <p className="mt-2 leading-relaxed text-stone">
              iPhone or Android, every clip is processed to play beautifully on
              any device — in your gallery the morning after, and in the
              download you keep.
            </p>
          </div>
          <div>
            <h2 className="text-lg font-medium">Part of the whole story</h2>
            <p className="mt-2 leading-relaxed text-stone">
              The same QR code collects photos and voice messages too, so the
              videos sit inside the full picture of the night — not in a folder
              on someone&apos;s laptop.
            </p>
          </div>
        </Container>
      </section>

      <section className="border-t border-ink/10 py-16">
        <Container className="max-w-3xl text-center">
          <p className="font-display font-bold tracking-tight text-3xl leading-snug md:text-4xl">
            Wedding videographers film the couple.{" "}
            <span className="text-gradient">
              The video guest book films everyone else
            </span>{" "}
            — the people you invited because they matter.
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
            <WaitlistForm source="video-guestbook" />
          </div>
        </Container>
      </section>
    </main>
  );
}
