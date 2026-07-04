import Link from "next/link";

const styles = {
  primary:
    "bg-gradient-brand text-white shadow-lg shadow-gold/25 hover:opacity-90",
  gold:
    "bg-gradient-brand text-white shadow-lg shadow-gold/25 hover:opacity-90",
  dark: "bg-ink text-white hover:bg-ink/85",
  outline:
    "border border-ink/15 bg-white text-ink hover:border-ink/30 hover:bg-ink/5",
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
      className={`inline-block rounded-full px-7 py-3.5 text-sm font-semibold transition-all ${styles[variant]} ${className}`}
    >
      {children}
    </Link>
  );
}
