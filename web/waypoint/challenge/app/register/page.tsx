import Link from "next/link";
import RegisterForm from "@/components/RegisterForm";

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-6 py-16">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2 font-display text-lg font-semibold text-ink">
          <span aria-hidden className="inline-block h-2 w-2 rounded-full bg-gold" />
          Waypoint
        </Link>
        <div className="waypoint-card p-8">
          <h1 className="mb-1 font-display text-2xl font-semibold text-ink">Start your route</h1>
          <p className="mb-6 text-sm text-ink/60">A minute to set up, a lifetime of milestones.</p>
          <RegisterForm />
        </div>
      </div>
    </main>
  );
}
