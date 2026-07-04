# The Guestbook — theguestbook.com.au

Premium digital event guestbook. Guests scan a QR code and — with no app to
download — leave photos, short videos, and voice messages. Everything is
revealed the morning after the event and kept as a private online keepsake.

**Read [BUILD_PLAN.md](./BUILD_PLAN.md) first** — it holds the locked
decisions (pricing, Cloudflare Stream, iOS upload architecture, phase order).
The original product/SEO spec lives alongside it.

## Status: Phase 0 — capture → upload risk spike

`/spike` proves the riskiest part of the product before anything else is
built: in-browser capture (photo / 15s video / 60s voice), an IndexedDB
persistence queue, and resumable chunked uploads with retry + backoff.

Key constraints baked in (see comments in `src/lib/upload/`):

- **iOS Safari has no Background Sync** — uploads are foreground-first with
  honest "keep this page open" UX. Service-worker sync is an Android-only
  enhancement later.
- **Media never proxies through the app server** in production — browsers PUT
  directly to Cloudflare R2 via presigned URLs (single PUT ≤8MB, S3 multipart
  above). `STORAGE_MODE=local` (default) writes to `.uploads/` for
  credential-free dev.
- Cross-device codecs (Safari mp4/AAC vs Chrome webm/opus, HEIC photos) are
  captured as-is; normalisation is server-side in Phase 2 (video via
  Cloudflare Stream).

## Dev

```bash
npm install
npm run dev     # http://localhost:3000/spike
```

No env vars needed for local mode. For real R2 uploads, copy `.env.example`
to `.env.local` and fill in the R2 section (bucket CORS config is documented
there).

Testing capture on a real phone requires HTTPS (getUserMedia is blocked on
plain http off-localhost) — deploy to Vercel or use a tunnel.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind 4 · Supabase (Phase 2+) ·
Cloudflare R2 + Stream · Stripe + Afterpay (Phase 3) · Vercel
