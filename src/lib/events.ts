// Shared event shape. Client components import the type from here;
// lookups/creation live in src/lib/server/events.ts (fs/DB access).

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
  createdAt?: string;
}
