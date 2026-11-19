import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProfileCard from "@/components/ProfileCard";

export default async function ProfilePage() {
  const session = await getCurrentUser();
  if (!session) redirect("/login?next=/profile");

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={session} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
        <p className="font-mono text-xs uppercase tracking-wide text-ink/50">Profile</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-ink">Your voyage log</h1>
        <p className="mt-2 max-w-xl text-ink/60">
          The details that identify you on Waypoint.
        </p>
        <div className="mt-8">
          <ProfileCard />
        </div>
      </main>
      <Footer />
    </div>
  );
}
