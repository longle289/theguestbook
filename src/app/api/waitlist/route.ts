import { NextResponse } from 'next/server';
import { appendFile, mkdir } from 'fs/promises';
import path from 'path';

// Waitlist signups. With Supabase configured (see SETUP_STEPS.md §4) rows
// go to the `waitlist` table via PostgREST using the service-role key.
// Without it: dev appends to a local file; production returns 503 rather
// than silently dropping emails.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const source = typeof body?.source === 'string' ? body.source.slice(0, 50) : 'site';
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ error: 'Invalid email' }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceKey) {
    const res = await fetch(`${supabaseUrl}/rest/v1/waitlist`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`,
        'content-type': 'application/json',
        prefer: 'resolution=ignore-duplicates',
      },
      body: JSON.stringify([{ email, source }]),
    });
    if (!res.ok && res.status !== 409) {
      return NextResponse.json({ error: 'Could not save' }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  if (process.env.NODE_ENV !== 'production') {
    const dir = path.join(process.cwd(), '.waitlist');
    await mkdir(dir, { recursive: true });
    await appendFile(
      path.join(dir, 'waitlist.ndjson'),
      JSON.stringify({ email, source, at: new Date().toISOString() }) + '\n'
    );
    return NextResponse.json({ ok: true, dev: true });
  }

  return NextResponse.json(
    { error: 'Waitlist not configured yet' },
    { status: 503 }
  );
}
