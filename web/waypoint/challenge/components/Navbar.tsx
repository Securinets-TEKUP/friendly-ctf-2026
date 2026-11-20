"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SessionPayload } from "@/lib/auth";

export default function Navbar({ user = null }: { user?: SessionPayload | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/logout", { method: "POST" });
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
          <span aria-hidden className="inline-block h-2 w-2 rounded-full bg-gold" />
          Waypoint
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          <Link href="/#route" className="text-sm text-ink/70 transition hover:text-ink">
            How it works
          </Link>
          <Link href="/#features" className="text-sm text-ink/70 transition hover:text-ink">
            Features
          </Link>
          <Link href="/#team" className="text-sm text-ink/70 transition hover:text-ink">
            Team
          </Link>

          {user ? (
            <>
              <Link href="/dashboard" className="text-sm text-ink/70 transition hover:text-ink">
                Dashboard
              </Link>
              <Link href="/profile" className="text-sm text-ink/70 transition hover:text-ink">
                Profile
              </Link>
              {user.role === "admin" && (
                <Link href="/admin" className="text-sm text-gold-dim transition hover:text-ink">
                  Admin
                </Link>
              )}
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="focus-ring rounded-full border border-line px-4 py-2 text-sm font-medium text-ink transition hover:bg-paper-2 disabled:opacity-60"
              >
                {loggingOut ? "Signing out…" : "Sign out"}
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm text-ink/70 transition hover:text-ink">
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-ink-2"
              >
                Start your route
              </Link>
            </>
          )}
        </div>

        <button
          className="flex flex-col gap-1.5 md:hidden focus-ring"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          <span className="h-0.5 w-6 bg-ink" />
          <span className="h-0.5 w-6 bg-ink" />
        </button>
      </nav>

      {open && (
        <div className="flex flex-col gap-4 border-t border-line px-6 py-4 md:hidden">
          <Link href="/#route" onClick={() => setOpen(false)} className="text-sm text-ink/70">
            How it works
          </Link>
          <Link href="/#features" onClick={() => setOpen(false)} className="text-sm text-ink/70">
            Features
          </Link>
          <Link href="/#team" onClick={() => setOpen(false)} className="text-sm text-ink/70">
            Team
          </Link>

          {user ? (
            <>
              <Link href="/dashboard" onClick={() => setOpen(false)} className="text-sm font-medium text-ink">
                Dashboard
              </Link>
              <Link href="/profile" onClick={() => setOpen(false)} className="text-sm text-ink/70">
                Profile
              </Link>
              {user.role === "admin" && (
                <Link href="/admin" onClick={() => setOpen(false)} className="text-sm text-gold-dim">
                  Admin
                </Link>
              )}
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="text-left text-sm font-medium text-danger disabled:opacity-60"
              >
                {loggingOut ? "Signing out…" : "Sign out"}
              </button>
            </>
          ) : (
            <>
              <Link href="/login" onClick={() => setOpen(false)} className="text-sm text-ink/70">
                Sign in
              </Link>
              <Link href="/register" onClick={() => setOpen(false)} className="text-sm font-medium text-ink">
                Start your route
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
