# The Guestbook — Consolidated Build Plan
*Derived from TheGuestbook_Build_Spec.md (2026-07-04) + planning decisions. This document records the deltas and decisions; the original spec remains the source for positioning and SEO targets. The spec's design brief is superseded — see decision 0.*

## Locked decisions

0. **Design direction (revised 2026-07-04, supersedes the spec's "Editorial
   Keepsake" brief):** modern app-brand style à la lense.app — Bricolage
   Grotesque display + Inter body, rose→amber "champagne" gradient accent
   (deliberately not Lense purple), white canvas with pastel rose/peach
   tints, rounded-3xl cards, pill buttons, badge/check pills. No serif or
   italic editorial styling anywhere. The user explicitly rejected the
   editorial look after seeing it built. Applies to everything: marketing,
   host dashboard, guest capture UI, printable cards.
0b. **Positioning (revised 2026-07-04):** do NOT anchor the brand against
   audio-guestbook phone hire / "$300+" comparisons — the user's generation
   (current wedding cohort) doesn't know or use those services. Brand
   surfaces position against what buyers actually experience: memories
   scattered across 100 camera rolls, the group-chat photo beg, dead
   hashtags, unused shared albums, disposable cameras on tables. The
   /vs/audio-guestbook-vs-phone-hire page is retained ONLY as a
   search-interception asset (unlinked from brand surfaces; reached via
   search by people already comparing phone hire).
1. **Video pipeline: Cloudflare Stream** — managed transcode + adaptive playback solves the iPhone-HEVC-won't-play-on-Android problem. Encoding is free; storage $5/1,000 min/month; delivery $1/1,000 min.
2. **Stream lifecycle policy (day-one requirement):** when an event's hosted-gallery period ends, download final MP4s from Stream into R2 and delete the Stream copies. Long-term archives serve plain MP4 from R2 (zero egress). Prevents the only unbounded recurring cost.
3. **Marketing-early build order:** priority SEO pages deploy with a waitlist while the product is built, so Google ages/indexes them months before launch.
4. **Fresh Next.js 15 + TypeScript + Tailwind repo in this folder**, git init'd.

## Pricing (updated from spec)

| Tier | Price (AUD) | Includes |
|------|------------|----------|
| Free | $0 | 20 photos, 7-day gallery |
| Standard | $89 | Unlimited photos + **voice messages**, 3-month gallery, printable cards, download archive |
| Premium | $149 | + video guestbook, 12-month gallery, custom branding |
| Keepsake | $229 | + 5-year gallery with free renewal while service operates, photobook credit, priority support |

Rationale:
- Voice moved into Standard — the SEO strategy targets "audio guestbook" searches; gating voice behind Premium would bait-and-switch those landers. $89 vs $300 phone hire keeps the wedge.
- Video stays the Premium hook (phone hire doesn't offer it at all).
- Download archive at every paid tier: costs ~nothing (R2 zero egress), major trust signal.
- "Forever" replaced with "5-year + free renewal" — honest, no infinite service liability. Archive download is the true "kept forever" guarantee.
- Blended payment fee assumption ~3–4% (Stripe 1.75%+30¢ domestic; Afterpay ~6%+30¢).
- Live slideshow mode free on all tiers (it advertises to every guest in the room).

Unit economics check (worst-case 100-guest Premium event: 400 photos, 50 voice, 80 videos):
~$5 total first-year cost (R2 ~$0.03/mo, Stream storage ~$0.10/mo, delivery ~$0.50, Stripe ~$2.90) → ~96% gross margin at $149.

## Critical architecture correction: iOS reality

The spec's "background-uploads via service worker when signal returns" does not work on iOS Safari (~55–60% of AU guests):
- No Background Sync API — uploads only run while the page is open.
- Safari can evict IndexedDB after 7 days (or sooner under pressure) for non-installed web apps.
- MediaRecorder outputs differ (audio/mp4 vs webm); iPhone video is HEVC; photos may arrive HEIC.

Therefore:
- **Foreground-first uploads**: resumable/chunked, direct-to-R2 via presigned URLs (also required by Vercel's 4.5MB body limit — never proxy media through the app). Service-worker background sync is a progressive enhancement on Android only.
- **Honest upload UX**: persistent progress, "keep this page open", clear "will finish when you're back in signal" state, retry with backoff.
- **Media normalisation**: video via Cloudflare Stream; HEIC→JPEG conversion; audio normalised to a universal format (AAC/mp4); thumbnails generated server-side.

## Security / abuse (design-in, not retrofit)

- QR/link carries an unguessable event token (pretty slug for display only).
- Server-side file type + size validation; per-event and per-device rate caps.
- Guest device/session ID (anonymous) — enables retake/delete-own-contribution and shot-counter enforcement.
- Contributions hidden-by-default option + host moderation; automated safety-net moderation for "sealed until morning" events.
- Free tier is photos-only with a 20-item cap (small abuse surface).

## Product decision: the "no peeking" toggle

Reveal mode is host-configurable:
- **Moderate as we go** — host sees contributions immediately, guests/gallery still sealed until reveal.
- **Seal it until morning** — host also waits (the surprise); automated moderation as safety net.
This is both a settings requirement and a marketing feature.

## Data model additions (beyond spec)

- `contributions`: + `upload_status`, `mime_type`, `size_bytes`, `stream_video_id` (nullable), `guest_device_id`
- `guest_devices` (anonymous device/session registry per event)
- `event_settings` (reveal mode, shot limit, caps, branding)
- `export_jobs` (async archive zip generation)
- `media_lifecycle` state on events (stream_active → archived_to_r2)

## Build phases (revised order — riskiest first)

- **Phase 0 — Risk spike** (throwaway-OK): in-browser photo/video/voice capture + resumable upload to R2 + Stream ingestion, tested on real iPhone Safari and Android Chrome, including flaky-network simulation. Everything rests on this.
- **Phase 1 — Design system + marketing shell**: tokens ("Editorial Keepsake" palette/type from spec), component library, homepage with morning-after-reveal hero, `/audio-guestbook`, `/video-guestbook`, `/vs/audio-guestbook-vs-phone-hire`, `/pricing` + waitlist. Deploy to production, submit for indexing.
- **Phase 2 — Guest capture, productionised**: PWA capture flow, offline queue with honest iOS UX, upload pipeline, media normalisation, shot counter.
- **Phase 3 — Host flow**: event creation, QR + printable card generation, dashboard, Stripe + Afterpay.
- **Phase 4 — Reveal & gallery**: reveal logic + no-peeking toggle, playable voice/video cards, moderation, archive downloads, Stream→R2 lifecycle job.
- **Phase 5 — Remaining SEO pages**: all `/events/*`, remaining `/vs/*`, blog cluster, schema markup (Product, FAQPage, LocalBusiness, Review), Core Web Vitals pass.
- **Phase 6 — Launch + V1.1**: live modes first (see below), then AI culling, face grouping, photobook upsell.

## Live modes (V1.1 priority, decided 2026-07-05)

First V1.1 feature after Phase 4, per-event **host opt-in**:

1. **Live slideshow at the venue** — a screen/projector URL cycling photos
   as they upload. Feeds the room's energy; every event it runs at
   advertises the product to 100+ guests. Free on all tiers (marketing).
2. **Private live-feed link** — unlisted "watch tonight live" URL for
   remote family, or for corporate hosts to put on a screen. Same feature
   underneath; no public exposure.
3. **Corporate "live mode" event type** — delayed reveal matters less for
   corporate events; a live wall is a real differentiator there.

**Video effects decision (2026-07-05):** video files are never re-encoded
or baked with effects on the guest's phone. Any "frame" treatment for
video is presentation-layer only — the keepsake card (matte frame, guest
name, event caption) rendered around the player at preview, in the
gallery, and in the slideshow. Photo filters/stamp bake client-side;
video stays pristine.

Explicitly rejected: **auto-posting to Facebook/social pages.** It breaks
the delayed-reveal signature and the guest consent line ("shared only with
the hosts' private gallery"), publishes unmoderated content in real time,
and carries heavy Meta App Review overhead. Post-reveal, a host-controlled
"share highlights" button (moderated, hand-picked items) is fine and can
ride along later.

## Open items (not blocking)

- Trademark/name check: "The Guestbook" collides with an existing US hotel-rewards brand — worth a quick AU trademark search before spending on brand assets.
- Wedding directory listings (Easy Weddings, WedShed) and vendor-referral program — post-launch.
- AU Privacy Act compliance, guest consent notice on capture screen, ToS/privacy pages — needed by Phase 3 (payments) at latest.
