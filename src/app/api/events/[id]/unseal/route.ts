import { NextResponse } from 'next/server';
import { updateEvent } from '@/lib/server/events';

// Break the "no peeking" seal early — flips the event to moderate-as-you-go.
// Dev-only until Supabase Auth.

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (process.env.NODE_ENV === 'production' && !process.env.ALLOW_DEV_EVENTS) {
    return NextResponse.json(
      { error: 'Requires host accounts (coming with Supabase)' },
      { status: 503 }
    );
  }
  const { id } = await params;
  const updated = await updateEvent(id, { revealMode: 'peek' });
  if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
