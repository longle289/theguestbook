import type { Metadata } from "next";
import Container from "@/components/Container";
import Button from "@/components/Button";
import FaqSection from "@/components/FaqSection";
import WaitlistForm from "@/components/WaitlistForm";

export const metadata: Metadata = {
  title: "Audio Guestbook App vs Phone Hire: Save $200+ (2026 Guide)",
  description:
    "Comparing an audio guestbook app with hiring a retro phone in Australia: real costs ($89 vs $300–$450), what each captures, setup on the day, and what you keep afterwards.",
  alternates: { canonical: "/vs/audio-guestbook-vs-phone-hire" },
};

const rows: [string, string, string][] = [
  ["Typical cost (AU)", "From $89 flat", "$300–$450 per night, plus bond with some companies"],
  ["What it captures", "Voice + photos + 15s videos", "Voice only"],
  ["Guest limit", "Unlimited — one flat price", "One handset; guests queue for it"],
  ["Names on messages", "Every contribution is named", "Anonymous unless guests introduce themselves"],
  ["Setup on the day", "A printed card on each table", "Delivery windows, a power point, a table, return logistics"],
  ["Bad-reception venues", "Saves on the guest's phone, uploads when in range", "Works offline (it's a phone), but it's the only capture point"],
  ["If it breaks / gets knocked over", "Nothing to break — it's every guest's own phone", "One point of failure for the whole night"],
  ["Afterwards", "Morning-after reveal gallery + full-quality download, yours forever", "Audio files emailed in ~1–2 weeks; the phone goes back"],
];

const faqs = [
  {
    q: "How much does audio guestbook phone hire cost in Australia?",
    a: "Established Australian hire companies typically charge $300–$450 for a single event, sometimes with delivery fees or a bond on top. That covers one retro handset for the night, voice recordings only.",
  },
  {
    q: "How much does The Guestbook cost by comparison?",
    a: "From $89 flat per event for unlimited named voice messages and unlimited photos, or $149 with 15-second video messages included. Even the top Keepsake tier at $229 is well under a night's phone hire.",
  },
  {
    q: "Isn't the retro phone part of the charm?",
    a: "It photographs beautifully, and if the handset aesthetic is the priority, hire is a fine choice. Our take: the recordings are the keepsake, not the prop — and a QR card means nobody queues, messages are named, and you get photos and video from the same table card.",
  },
  {
    q: "What if older guests aren't comfortable with QR codes?",
    a: "Scanning a QR code opens the recorder instantly — no app, no account, one big record button. In practice, if a guest can take a photo on their phone, they can leave a message. And any confident nephew can help in five seconds.",
  },
  {
    q: "Do we keep the recordings forever with each option?",
    a: "With The Guestbook, yes — every paid tier includes a full-quality download of everything, plus an online gallery (up to 5 years on Keepsake, renewed free). With phone hire, you're typically emailed the audio files after the event and the hardware goes back.",
  },
];

export default function VsPhoneHirePage() {
  return (
    <main>
      <section className="py-16 md:py-24">
        <Container className="max-w-3xl">
          <span className="inline-block rounded-full bg-blush px-4 py-1.5 text-sm font-semibold text-gold">⚖️ The comparison</span>
          <h1 className="mt-3 font-display font-bold tracking-tight text-5xl leading-[1.05] md:text-6xl">
            Audio guestbook app vs phone hire — what $300 actually buys.
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-stone">
            The retro telephone is a lovely prop. But you&apos;re not buying a
            prop — you&apos;re buying the voices of everyone you love, captured
            on the best night of your life. Here&apos;s an honest look at both
            ways to get them.
          </p>
        </Container>
      </section>

      <section className="border-t border-ink/10 py-16">
        <Container className="max-w-4xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink/15">
                  <th className="py-3 pr-4 font-normal text-stone"></th>
                  <th className="py-3 pr-4 font-medium">The Guestbook</th>
                  <th className="py-3 font-normal text-stone">Phone hire</th>
                </tr>
              </thead>
              <tbody className="[&_td]:py-3.5 [&_td]:pr-4 [&_td]:align-top [&_tr]:border-b [&_tr]:border-ink/10">
                {rows.map(([label, us, them]) => (
                  <tr key={label}>
                    <td className="text-stone">{label}</td>
                    <td className="font-medium">{us}</td>
                    <td className="text-stone">{them}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-6 text-xs text-stone">
            Hire pricing reflects typical published rates from Australian audio
            guestbook hire companies as of 2026. Always check current prices.
          </p>
        </Container>
      </section>

      <section className="border-t border-ink/10 py-16">
        <Container className="grid max-w-4xl gap-10 md:grid-cols-2">
          <div>
            <h2 className="font-display font-bold tracking-tight text-2xl">When phone hire makes sense</h2>
            <p className="mt-3 leading-relaxed text-stone">
              You love the retro handset as a styling piece, your venue has a
              perfect corner for it, and voice-only is genuinely all you want.
              The established hire companies run a polished service — this is
              the premium-prop option, priced like one.
            </p>
          </div>
          <div>
            <h2 className="font-display font-bold tracking-tight text-2xl">When The Guestbook wins</h2>
            <p className="mt-3 leading-relaxed text-stone">
              You want photos and video as well as voices, named messages, no
              queue at a single handset, nothing to break or return — and
              $200+ back in the budget. The keepsake is the point, and you
              keep all of it, forever.
            </p>
          </div>
        </Container>
      </section>

      <section className="border-t border-ink/10 py-16 text-center">
        <Container className="max-w-3xl">
          <p className="font-display font-bold tracking-tight text-3xl leading-snug md:text-4xl">
            Save the <span className="text-gradient">$200+</span>. Spend it on
            the honeymoon. Keep every voice.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Button href="/pricing" variant="gold">See pricing</Button>
            <Button href="/audio-guestbook" variant="outline">
              How our audio guestbook works
            </Button>
          </div>
        </Container>
      </section>

      <FaqSection faqs={faqs} />

      <section className="py-16">
        <Container className="flex max-w-2xl flex-col items-center text-center">
          <h2 className="font-display font-bold tracking-tight text-4xl">Launching soon across Australia</h2>
          <p className="mt-3 max-w-md text-stone">
            Early access + founding-event pricing for the list.
          </p>
          <div className="mt-7">
            <WaitlistForm source="vs-phone-hire" />
          </div>
        </Container>
      </section>
    </main>
  );
}
