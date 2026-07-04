import Link from "next/link";

const styles = {
  primary:
    "bg-ink text-bone hover:bg-ink/85",
  gold:
    "bg-gold text-bone hover:bg-gold/90",
  outline:
    "border border-ink/20 text-ink hover:border-ink/40 hover:bg-ink/5",
} as const;

export default function Button({
  href,
  variant = "primary",
  children,
  className = "",
}: {
  href: string;
  variant?: keyof typeof styles;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`inline-block rounded-full px-7 py-3 text-sm font-medium tracking-wide transition-colors ${styles[variant]} ${className}`}
    >
      {children}
    </Link>
  );
}
