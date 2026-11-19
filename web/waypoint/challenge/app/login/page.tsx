import { Suspense } from "react";
import Link from "next/link";
import LoginForm from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-6 py-16">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2 font-display text-lg font-semibold text-ink">
          <span aria-hidden className="inline-block h-2 w-2 rounded-full bg-gold" />
          Waypoint
        </Link>
        <div className="waypoint-card p-8">
          <h1 className="mb-1 font-display text-2xl font-semibold text-ink">Welcome back</h1>
          <p className="mb-6 text-sm text-ink/60">Sign in to pick up where you left off.</p>
          <Suspense fallback={null}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
