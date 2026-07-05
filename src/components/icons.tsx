// Brand icon set — consistent 24px outline icons, 1.75 stroke, currentColor.
// Replaces OS emoji (which render as glossy 3D objects and cheapen the
// flat design). Keep this the ONLY icon source for product surfaces.

function Base({
  children,
  className = "",
  filled = false,
}: {
  children: React.ReactNode;
  className?: string;
  filled?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {children}
    </svg>
  );
}

export function CameraIcon({ className }: { className?: string }) {
  return (
    <Base className={className}>
      <path d="M6.8 6.5l.93-1.55A2 2 0 019.45 4h5.1a2 2 0 011.72.95l.93 1.55H20A1.5 1.5 0 0121.5 8v10a1.5 1.5 0 01-1.5 1.5H4A1.5 1.5 0 012.5 18V8A1.5 1.5 0 014 6.5h2.8z" />
      <circle cx="12" cy="12.6" r="3.4" />
    </Base>
  );
}

export function VideoIcon({ className }: { className?: string }) {
  return (
    <Base className={className}>
      <rect x="2.5" y="6.5" width="12.5" height="11" rx="2" />
      <path d="M15 10.7l4.6-2.8a.6.6 0 01.9.5v7.2a.6.6 0 01-.9.5L15 13.3v-2.6z" />
    </Base>
  );
}

export function MicIcon({ className }: { className?: string }) {
  return (
    <Base className={className}>
      <path d="M12 15a3.2 3.2 0 003.2-3.2V6.2a3.2 3.2 0 10-6.4 0v5.6A3.2 3.2 0 0012 15z" />
      <path d="M18.2 10.6a6.2 6.2 0 01-12.4 0" />
      <path d="M12 16.8V20.5M8.8 20.5h6.4" />
    </Base>
  );
}

export function SparkleIcon({ className }: { className?: string }) {
  return (
    <Base className={className} filled>
      <path d="M12 2.5l2 5.3 5.3 2-5.3 2-2 5.3-2-5.3-5.3-2 5.3-2 2-5.3z" />
      <path d="M18.8 14.5l.95 2.55 2.55.95-2.55.95-.95 2.55-.95-2.55-2.55-.95 2.55-.95.95-2.55z" />
    </Base>
  );
}

export function MoonIcon({ className }: { className?: string }) {
  return (
    <Base className={className}>
      <path d="M20.5 13.2A8.2 8.2 0 1110.8 3.5a6.6 6.6 0 009.7 9.7z" />
    </Base>
  );
}

export function CheckIcon({ className }: { className?: string }) {
  return (
    <Base className={className}>
      <path d="M5 12.5l4.3 4.3L19 7.5" />
    </Base>
  );
}

export function FlipIcon({ className }: { className?: string }) {
  return (
    <Base className={className}>
      <path d="M4.5 9.5a8 8 0 0113.4-3.6l2 1.9" />
      <path d="M19.9 3.6v4.2h-4.2" />
      <path d="M19.5 14.5a8 8 0 01-13.4 3.6l-2-1.9" />
      <path d="M4.1 20.4v-4.2h4.2" />
    </Base>
  );
}

export function WallIcon({ className }: { className?: string }) {
  return (
    <Base className={className}>
      <rect x="3" y="7" width="13.5" height="13.5" rx="1.8" />
      <path d="M7.5 4h11A2.5 2.5 0 0121 6.5v11" />
      <circle cx="7.6" cy="11.6" r="1.4" />
      <path d="M3.5 17.5l3.6-3.4a1.4 1.4 0 011.9 0l3.2 3 1.4-1.3a1.4 1.4 0 011.9 0l1 1" />
    </Base>
  );
}

export function DownloadIcon({ className }: { className?: string }) {
  return (
    <Base className={className}>
      <path d="M12 3.5v11M7.5 10l4.5 4.5L16.5 10" />
      <path d="M4.5 16.5v2A2 2 0 006.5 20.5h11a2 2 0 002-2v-2" />
    </Base>
  );
}

export function ChevronIcon({ className }: { className?: string }) {
  return (
    <Base className={className}>
      <path d="M9 5.5l7 6.5-7 6.5" />
    </Base>
  );
}

/** Corner foliage flourish used by the Botanical frame preview. */
export function FoliageCorner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 60" fill="none" aria-hidden className={className}>
      <path
        d="M4 56C10 38 22 22 52 8"
        stroke="#7d8a6f"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path d="M14 42c-6-1-9 2-10 6 5 1 8-2 10-6z" fill="#7d8a6f" />
      <path d="M22 32c-6-2-10 0-12 4 4 2 9 0 12-4z" fill="#93a284" />
      <path d="M32 22c-5-3-10-2-13 1 3 3 9 3 13-1z" fill="#7d8a6f" />
      <path d="M43 14c-4-3-9-3-12-1 2 4 7 5 12 1z" fill="#93a284" />
      <circle cx="50" cy="9" r="2.4" fill="#b8985a" />
      <circle cx="9" cy="51" r="1.8" fill="#b8985a" />
    </svg>
  );
}
