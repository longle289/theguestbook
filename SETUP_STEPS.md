# Your Desk Checklist — The Guestbook

Everything here is stuff only you can do (accounts, payments, phone in hand).
Ordered by priority. Steps 1–3 unblock real-device testing and deployment;
4–6 can wait until their phase.

---

## 1. Cloudflare R2 (unblocks real media storage) — ~15 min

1. Go to https://dash.cloudflare.com and sign up / log in.
2. In the left sidebar: **R2 Object Storage** → follow the prompt to enable R2
   (requires a card on file, but storage is $0.015/GB/month and there's a
   10GB free tier — expect $0 for months).
3. **Create bucket**:
   - Name: `theguestbook-media`
   - Location: **Asia-Pacific (APAC)** (closest to AU guests)
   - Leave storage class Standard. Create.
4. **API token**: R2 → Manage R2 API Tokens → Create API Token
   - Name: `theguestbook-app`
   - Permissions: **Object Read & Write**
   - Specify bucket: `theguestbook-media` only
   - Create, then copy all three values shown: **Access Key ID**,
     **Secret Access Key**, and note your **Account ID** (top of the R2 page
     or in the S3 endpoint URL).
5. **CORS** (required for browser uploads): open the bucket → **Settings** →
   **CORS policy** → Add, and paste:
   ```json
   [
     {
       "AllowedOrigins": ["http://localhost:3000"],
       "AllowedMethods": ["PUT", "GET"],
       "AllowedHeaders": ["content-type"],
       "ExposeHeaders": ["ETag"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```
   (When we deploy, we'll add the Vercel URL and later
   `https://theguestbook.com.au` to `AllowedOrigins`.)
6. In the project folder, copy `.env.example` to `.env.local` and fill in:
   ```
   STORAGE_MODE=r2
   R2_ACCOUNT_ID=<your account id>
   R2_ACCESS_KEY_ID=<access key id>
   R2_SECRET_ACCESS_KEY=<secret>
   R2_BUCKET=theguestbook-media
   ```
7. Test: `npm run dev`, open http://localhost:3000/spike, add a photo —
   it should appear in the bucket (R2 → theguestbook-media → Objects).

**Skip for now:** Cloudflare Stream (video transcoding). We wire it in
Phase 2 — it's a $5/month minimum subscription under Stream in the same
dashboard when we're ready.

---

## 2. GitHub + Vercel deploy (unblocks phone testing) — ~15 min

The repo is committed locally but has no remote yet.

1. Create a **private** GitHub repo called `theguestbook`
   (https://github.com/new — no README/gitignore, completely empty).
2. In a terminal in the project folder:
   ```
   git remote add origin https://github.com/<your-username>/theguestbook.git
   git push -u origin master
   ```
3. Go to https://vercel.com → sign up with that GitHub account →
   **Add New → Project** → import `theguestbook`. Framework auto-detects
   as Next.js; don't change build settings.
4. Before hitting Deploy, expand **Environment Variables** and add the same
   values as your `.env.local` (STORAGE_MODE, R2_*). 
5. Deploy. You'll get a URL like `https://theguestbook-xxxx.vercel.app`.
6. Add that URL to the R2 CORS `AllowedOrigins` list (step 1.5 above).

---

## 3. The real-phone test (THE Phase 0 exit test) — ~10 min

On your iPhone (Safari), open `https://<your-vercel-url>/spike` and run
through this script. If you have access to an Android too, repeat there.

- [ ] **Photo**: "Take a photo" opens the camera; photo uploads to "Saved ✓".
- [ ] **Video**: record ~10s; preview plays back; uploads to "Saved ✓".
- [ ] **Voice**: record ~15s; preview plays back; uploads to "Saved ✓".
- [ ] **The killer test — airplane mode**: turn on airplane mode, record a
      voice message, tap "Add to guestbook" (it should sit at "Waiting…"),
      then turn airplane mode off *without closing the page* — it should
      upload automatically within seconds.
- [ ] **Reload recovery**: airplane mode on → record another voice message →
      close Safari completely → reopen the page (still in airplane mode, it
      should show the item queued) → airplane mode off → it uploads.
- [ ] Check the files exist in the R2 bucket and download/play one video and
      one voice message **on a different device** (e.g. your PC).

Tell me anything that failed or felt off — exact step + what happened is
plenty. This is the go/no-go for the whole architecture.

---

## 4. Supabase (unblocks waitlist storage + all of Phase 2/3) — ~10 min

1. https://supabase.com → New project:
   - Name: `theguestbook`, Region: **Sydney (ap-southeast-2)**
   - Save the database password somewhere safe.
2. Project Settings → API: copy **Project URL**, **anon public** key, and
   **service_role** key.
3. SQL Editor → New query, run:
   ```sql
   create table waitlist (
     id uuid primary key default gen_random_uuid(),
     email text unique not null,
     source text,
     created_at timestamptz default now()
   );
   alter table waitlist enable row level security;
   -- no public policies: only the service role (our server) can write/read
   ```
4. Add to `.env.local` (and Vercel env vars):
   ```
   NEXT_PUBLIC_SUPABASE_URL=<project url>
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   SUPABASE_SERVICE_ROLE_KEY=<service_role key>
   ```
   Until these exist, waitlist signups save to a local file in dev and the
   form politely errors in production — so do this before sharing any URL.

---

## 5. Later (Phase 3 — I'll prompt you when we get there)

- **Stripe**: create account at https://stripe.com (AU business details,
  takes a day or two to verify) and enable **Afterpay/Clearpay** under
  Settings → Payment methods.
- **Domain**: confirm you own theguestbook.com.au and which registrar it's
  at. When ready: Vercel → Project → Settings → Domains → add it, then set
  the DNS records Vercel shows you at the registrar.

---

## 6. Optional but smart — ~10 min

- **Trademark sanity check**: search "guestbook" classes 9/42 at
  https://search.ipaustralia.gov.au/trademarks/search/quick — "The Guestbook"
  is also a US hotel-rewards brand (different industry/country, likely fine,
  but look before spending on brand assets).
- **Billing alerts**: Cloudflare → Billing → set a notification;
  Vercel → Settings → Billing → set a spend limit. (The Google Places
  lesson.)
