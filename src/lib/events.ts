// Event lookup for the guest experience.
// Dev fixture until Supabase is configured (SETUP_STEPS.md §4) — then this
// becomes a query against the events table keyed by the unguessable code
// embedded in each event's QR link.

export interface EventInfo {
  id: string;
  /** Unguessable token carried in the QR link — never the display slug. */
  code: string;
  title: string;
  eventDate: string; // ISO date
  revealLabel: string; // human label shown to guests
  photoLimit: number; // per-guest disposable-camera counter
  videoEnabled: boolean;
  audioEnabled: boolean;
  voicePrompt: string;
}

const DEV_EVENTS: EventInfo[] = [
  {
    id: 'demo-event',
    code: 'demo',
    title: 'Sarah & Tom',
    eventDate: '2026-10-17',
    revealLabel: '7:00am tomorrow',
    photoLimit: 12,
    videoEnabled: true,
    audioEnabled: true,
    voicePrompt: 'Say something to Sarah & Tom',
  },
];

export async function getEventByCode(code: string): Promise<EventInfo | null> {
  // TODO(Phase 3): Supabase lookup once NEXT_PUBLIC_SUPABASE_URL is set.
  return DEV_EVENTS.find((e) => e.code === code) ?? null;
}
