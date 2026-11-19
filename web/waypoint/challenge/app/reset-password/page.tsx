import { Suspense } from "react";
import Link from "next/link";
import ResetPasswordForm from "@/components/ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-6 py-16">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2 font-display text-lg font-semibold text-ink">
          <span aria-hidden className="inline-block h-2 w-2 rounded-full bg-gold" />
          Waypoint
        </Link>
        <div className="waypoint-card p-8">
          <h1 className="mb-1 font-display text-2xl font-semibold text-ink">Set a new password</h1>
          <p className="mb-6 text-sm text-ink/60">Pick something you haven't used before.</p>
          <Suspense fallback={null}>
            <ResetPasswordForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
