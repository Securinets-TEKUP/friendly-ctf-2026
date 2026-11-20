import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AdminHello from "@/components/AdminHello";

export default async function AdminPage() {
  const session = await getCurrentUser();

  if (!session) redirect("/login?next=/admin");
  if (session.role !== "admin") redirect("/dashboard");

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={session} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
        <p className="font-mono text-xs uppercase tracking-wide text-ink/50">Admin</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-ink">Welcome admin</h1>
        

        <div className="mt-8">
          <AdminHello />
        </div>
      </main>
      <Footer />
    </div>
  );
}
