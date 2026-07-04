// Single source of truth for tiers — used by /pricing, homepage teaser,
// and (Phase 3) Stripe checkout. Decisions recorded in BUILD_PLAN.md:
// voice lives in Standard (the audio-guestbook SEO wedge must be honest),
// video is the Premium hook, "forever" is sold as archive + 5yr gallery.

export interface Tier {
  name: string;
  price: number;
  blurb: string;
  features: string[];
  highlight?: boolean;
}

export const TIERS: Tier[] = [
  {
    name: "Free",
    price: 0,
    blurb: "A taster for small gatherings.",
    features: ["20 photos", "7-day online gallery", "No app for guests — just a QR code"],
  },
  {
    name: "Standard",
    price: 89,
    blurb: "The audio guestbook, without the $300 phone hire.",
    features: [
      "Unlimited photos",
      "Unlimited voice messages",
      "3-month online gallery",
      "Printable table cards & signage",
      "Download everything, keep it forever",
    ],
  },
  {
    name: "Premium",
    price: 149,
    blurb: "Photos, voice and video — the complete guestbook.",
    highlight: true,
    features: [
      "Everything in Standard",
      "Unlimited 15-second video messages",
      "12-month online gallery",
      "Your names & colours on the guest experience",
    ],
  },
  {
    name: "Keepsake",
    price: 229,
    blurb: "For the day you'll want to revisit for years.",
    features: [
      "Everything in Premium",
      "5-year online gallery, renewed free",
      "Photobook credit",
      "Priority support on your event day",
    ],
  },
];
