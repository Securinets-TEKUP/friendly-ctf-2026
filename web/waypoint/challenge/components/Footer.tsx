import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-line bg-paper">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-10 text-sm text-ink/60 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2 font-display text-base font-semibold text-ink">
          <span aria-hidden className="inline-block h-2 w-2 rounded-full bg-gold" />
          Waypoint
        </div>
        <p className="font-mono text-xs uppercase tracking-wide text-ink/50">
          lat 36.8065° &nbsp; lon 10.1815°
        </p>
        <div className="flex gap-6">
          <Link href="/login" className="transition hover:text-ink">
            Sign in
          </Link>
          <Link href="/register" className="transition hover:text-ink">
            Start your route
          </Link>
        </div>
      </div>
    </footer>
  );
}
