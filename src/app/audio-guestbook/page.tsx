import type { Metadata } from "next";
import Container from "@/components/Container";
import Button from "@/components/Button";
import FaqSection from "@/components/FaqSection";
import WaitlistForm from "@/components/WaitlistForm";

export const metadata: Metadata = {
  title: "Audio Guestbook Australia — From $89, No Phone Hire",
  description:
    "An audio guestbook without the $300+ phone hire. Guests scan a QR code and leave voice messages from their own phones — plus photos and video. Flat price per event, kept forever.",
  alternates: { canonical: "/audio-guestbook" },
};

const faqs = [
  {
    q: "What is an audio guestbook?",
    a: "An audio guestbook lets your wedding or event guests leave recorded voice messages instead of (or as well as) writing in a paper guestbook. Traditionally that meant hiring a retro telephone for the night; The Guestbook does it through a QR code and each guest's own phone — no hardware, no hire fees.",
  },
  {
    q: "How much does an audio guestbook cost in Australia?",
    a: "Hiring a physical audio guestbook phone typically costs $300–$450 for one event in Australia. The Guestbook starts at $89 per event, which includes unlimited voice messages and unlimited photos, with video available on Premium.",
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
            Hear their voices again — without hiring a $300 telephone.
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-stone">
            The audio guestbook is the most loved wedding trend in years, and
            for good reason: months later, it&apos;s the voices you go back to.
            But renting a retro phone for one night costs more than your cake.
            The Guestbook gives you unlimited voice messages through a QR code
            your guests scan with their own phones — from $89, flat.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button href="/#waitlist" variant="gold">Get early access</Button>
            <Button href="/vs/audio-guestbook-vs-phone-hire" variant="outline">
              Compare with phone hire
            </Button>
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
              to fill. No queue at a telephone table.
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
        <Container className="max-w-4xl">
          <h2 className="font-display font-bold tracking-tight text-3xl md:text-4xl">
            The Guestbook vs phone hire, at a glance
          </h2>
          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink/15 text-stone">
                  <th className="py-3 pr-4 font-normal"></th>
                  <th className="py-3 pr-4 font-medium text-ink">The Guestbook</th>
                  <th className="py-3 font-normal">Audio phone hire</th>
                </tr>
              </thead>
              <tbody className="[&_td]:py-3 [&_td]:pr-4 [&_tr]:border-b [&_tr]:border-ink/10">
                <tr>
                  <td className="text-stone">Price</td>
                  <td className="font-medium">From $89, flat</td>
                  <td>$300–$450 per night</td>
                </tr>
                <tr>
                  <td className="text-stone">Voice messages</td>
                  <td className="font-medium">Unlimited, named</td>
                  <td>Yes, anonymous unless they say so</td>
                </tr>
                <tr>
                  <td className="text-stone">Photos &amp; video</td>
                  <td className="font-medium">Included</td>
                  <td>—</td>
                </tr>
                <tr>
                  <td className="text-stone">Setup</td>
                  <td className="font-medium">Print a card</td>
                  <td>Delivery, power point, pickup/return</td>
                </tr>
                <tr>
                  <td className="text-stone">Afterwards</td>
                  <td className="font-medium">Private gallery + download, yours forever</td>
                  <td>Files emailed; phone goes back</td>
                </tr>
              </tbody>
            </table>
          </div>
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
