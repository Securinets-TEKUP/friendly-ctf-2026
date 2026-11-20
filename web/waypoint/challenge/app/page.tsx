import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getCurrentUser } from "@/lib/auth";

const FEATURES = [
  {
    title: "Plan the course",
    detail: "Turn a fuzzy goal into a short line of waypoints — the milestones that actually matter.",
  },
  {
    title: "Log as you go",
    detail: "Check in against each waypoint. No busywork, just a true read on where you stand.",
  },
  {
    title: "See the whole route",
    detail: "One view of the plan, the progress, and the distance left — for you or your whole crew.",
  },
];

// TODO: replace with your real team — this is placeholder data.
const TEAM = [
  { name: "black_shadow", role: "Administrator", email: "black_shadow@Waypoint.app" },
  { name: "Sabeer Tammam", role: "Developer", email: "SabeerTammam@Waypoint.app" },
  { name: "Issam Munjid", role: "Designer", email: "IssamMunjid@Waypoint.app" },
];

export default async function Home() {
  const session = await getCurrentUser();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={session} />

      <main className="flex-1">
        {/* Hero */}
        <section className="dark-panel relative overflow-hidden">
          <div className="mx-auto grid max-w-6xl gap-16 px-6 py-24 lg:grid-cols-2 lg:items-center lg:py-32">
            <div>
              <p className="font-mono text-xs uppercase tracking-wide text-gold">
                Waypoint · goal tracking, plotted like a chart
              </p>
              <h1 className="mt-4 font-display text-4xl font-semibold leading-tight sm:text-5xl">
                Chart the course.
                <br />
                Hit every waypoint.
              </h1>
              <p className="mt-6 max-w-md text-white/70">
                Waypoint turns your goals into a route: plan milestones, log progress as you
                go, and see exactly how far you've come — no busywork required.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/register"
                  className="focus-ring rounded-full bg-gold px-6 py-3 text-sm font-medium text-ink transition hover:bg-gold-dim"
                >
                  Start your route
                </Link>
                <Link
                  href="/login"
                  className="focus-ring rounded-full border border-white/20 px-6 py-3 text-sm font-medium text-white transition hover:bg-white/10"
                >
                  Sign in
                </Link>
              </div>
            </div>

            {/* Signature element: an animated route connecting three waypoints */}
            <div id="route" aria-hidden className="relative">
              <svg viewBox="0 0 480 320" className="w-full" role="img" aria-label="A route connecting three waypoints, A to B to C">
                <defs>
                  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="480" height="320" fill="url(#grid)" />
                <path
                  d="M 60 240 C 140 240, 150 100, 240 100 S 380 60, 420 60"
                  fill="none"
                  stroke="#E3A857"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="route-line"
                  pathLength={1}
                />
                {[
                  { x: 60, y: 240, label: "A" },
                  { x: 240, y: 100, label: "B" },
                  { x: 420, y: 60, label: "C" },
                ].map((p) => (
                  <g key={p.label}>
                    <circle cx={p.x} cy={p.y} r="6" fill="#10202F" stroke="#E3A857" strokeWidth="2" />
                    <text x={p.x} y={p.y - 16} textAnchor="middle" fill="#F5F6F4" fontSize="13" fontFamily="var(--font-mono)">
                      {p.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-24">
          <p className="font-mono text-xs uppercase tracking-wide text-ink/50">How it works</p>
          <h2 className="mt-2 max-w-lg font-display text-3xl font-semibold text-ink">
            Three waypoints. That's the whole method.
          </h2>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {FEATURES.map((f, i) => (
              <div key={f.title} className="waypoint-card p-6">
                <span className="font-mono text-xs uppercase tracking-wide text-gold-dim">
                  {String.fromCharCode(65 + i)}
                </span>
                <h3 className="mt-2 font-display text-lg font-semibold text-ink">{f.title}</h3>
                <p className="mt-2 text-sm text-ink/60">{f.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Team */}
        <section id="team" className="mx-auto max-w-6xl px-6 py-24">
          <p className="font-mono text-xs uppercase tracking-wide text-ink/50">Team</p>
          <h2 className="mt-2 max-w-lg font-display text-3xl font-semibold text-ink">
            The people building Waypoint
          </h2>
          <p className="mt-3 max-w-xl text-ink/60">
            Questions, bug reports, or just want to say hi — reach out directly.
          </p>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {TEAM.map((member) => (
              <div key={member.email} className="waypoint-card p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ink font-display text-lg text-paper">
                  {member.name.charAt(0).toUpperCase()}
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-ink">{member.name}</h3>
                <p className="mt-1 font-mono text-xs uppercase tracking-wide text-gold-dim">
                  {member.role}
                </p>
                <span className="mt-3 inline-block text-sm text-ink/60 underline decoration-dotted underline-offset-4">
  {member.email}
</span>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-line bg-paper-2">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-6 py-20 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink">Ready to plot your route?</h2>
              <p className="mt-2 text-ink/60">Free to start. No card required.</p>
            </div>
            <Link
              href="/register"
              className="focus-ring shrink-0 rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper transition hover:bg-ink-2"
            >
              Start your route
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
