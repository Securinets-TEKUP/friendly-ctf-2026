import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const WAYPOINTS = [
  { label: "A", title: "Set the course", detail: "Define what you're working toward and by when." },
  { label: "B", title: "Log progress", detail: "Check in as you go — the route updates itself." },
  { label: "C", title: "Arrive", detail: "See the whole voyage laid out once you're there." },
];

export default async function DashboardPage() {
  const session = await getCurrentUser();

  // Middleware already blocks unsigned-in visitors here — this is a second,
  // independent check at the page level.
  if (!session) redirect("/login?next=/dashboard");

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={session} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12">
        <p className="font-mono text-xs uppercase tracking-wide text-ink/50">Dashboard</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-ink">
          Fair winds, {session.name.split(" ")[0]}.
        </h1>
        <p className="mt-2 max-w-xl text-ink/60">
          This is where your route lives. Here's the shape of it — plan, log, arrive.
        </p>

        {session.role === "admin" && (
          <div className="mt-6 flex items-center justify-between rounded-lg border border-gold/30 bg-gold/10 px-4 py-3">
            <p className="text-sm text-ink">
              Welcome admin — you have access to the admin area.
            </p>
            <Link
              href="/admin"
              className="text-sm font-medium text-gold-dim underline decoration-dotted underline-offset-4"
            >
              Go to /admin
            </Link>
          </div>
        )}

        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {WAYPOINTS.map((wp) => (
            <div key={wp.label} className="waypoint-card p-6">
              <span className="font-mono text-xs uppercase tracking-wide text-gold-dim">
                Waypoint {wp.label}
              </span>
              <h2 className="mt-2 font-display text-lg font-semibold text-ink">{wp.title}</h2>
              <p className="mt-2 text-sm text-ink/60">{wp.detail}</p>
            </div>
          ))}
        </div>

        <div className="waypoint-card mt-8 p-6">
          <h2 className="font-display text-lg font-semibold text-ink">Nothing charted yet</h2>
          <p className="mt-2 text-sm text-ink/60">
            This starter dashboard is intentionally empty — wire it up to your own goals, tasks,
            or milestones data once you're ready.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
