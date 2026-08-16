import type { Metadata } from "next";
import { Bricolage_Grotesque, Great_Vibes, Inter } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Script face for the geofilter-style frames (Signature/Wreath) — names
// rendered live onto guest photos, wedding-geofilter style.
const greatVibes = Great_Vibes({
  variable: "--font-great-vibes",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://theguestbook.com.au"),
  title: {
    default: "The Guestbook — Photos, Videos & Voice Messages From Your Event",
    template: "%s | The Guestbook",
  },
  description:
    "The classic guestbook, reinvented. Guests scan a QR code — no app — and leave photos, videos and voice messages, revealed the morning after and kept forever.",
  openGraph: {
    siteName: "The Guestbook",
    locale: "en_AU",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-AU"
      className={`${bricolage.variable} ${inter.variable} ${greatVibes.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-body bg-bone text-ink">
        {children}
      </body>
    </html>
  );
}
