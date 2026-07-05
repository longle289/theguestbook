import { NextResponse } from 'next/server';
import { getEventById } from '@/lib/server/events';
import { moderateContribution } from '@/lib/server/contributions';

// Host moderation: hide / unhide / delete a contribution.
// Dev-only until Supabase Auth (same production guard as event creation).

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (process.env.NODE_ENV === 'production' && !process.env.ALLOW_DEV_EVENTS) {
    return NextResponse.json(
      { error: 'Moderation requires host accounts (coming with Supabase)' },
      { status: 503 }
    );
  }
  const { id } = await params;
  const event = await getEventById(id);
  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const body = await req.json().catch(() => null);
  const key = typeof body?.key === 'string' ? body.key : '';
  const action = body?.action;
  if (!key || !['hide', 'unhide', 'delete'].includes(action)) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  const ok = await moderateContribution(event.id, key, action);
  if (!ok) return NextResponse.json({ error: 'Unknown contribution' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
