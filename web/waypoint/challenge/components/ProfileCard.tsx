"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Profile = {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
};

export default function ProfileCard() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/profile")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setProfile(data.user);
          setName(data.user.name);
        }
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);

    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "Couldn't save changes");
      setSaving(false);
      return;
    }

    setProfile(data.user);
    setEditing(false);
    setSaving(false);
    setMessage("Saved.");
  }

  async function handleLogout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  if (!profile) {
    return (
      <div className="waypoint-card p-8 text-sm text-ink/50">Loading your voyage log…</div>
    );
  }

  const joined = new Date(profile.createdAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="waypoint-card p-8">
      <div className="mb-6 flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-ink font-display text-xl text-paper">
          {profile.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="font-display text-lg font-semibold text-ink">{profile.name}</p>
          <p className="font-mono text-xs uppercase tracking-wide text-ink/50">{profile.role}</p>
        </div>
      </div>

      {message && <p className="mb-4 text-sm text-teal">{message}</p>}
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      {editing ? (
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div>
            <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-ink">
              Name
            </label>
            <input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="focus-ring h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
            />
          </div>
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="focus-ring h-10 rounded-full bg-ink px-5 text-sm font-medium text-paper transition hover:bg-ink-2 disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setName(profile.name);
              }}
              className="focus-ring h-10 rounded-full border border-line px-5 text-sm font-medium text-ink transition hover:bg-paper-2"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <dl className="grid grid-cols-1 gap-4 border-t border-line pt-6 sm:grid-cols-2">
          <div>
            <dt className="font-mono text-xs uppercase tracking-wide text-ink/50">Email</dt>
            <dd className="mt-1 text-sm text-ink">{profile.email}</dd>
          </div>
          <div>
            <dt className="font-mono text-xs uppercase tracking-wide text-ink/50">Aboard since</dt>
            <dd className="mt-1 text-sm text-ink">{joined}</dd>
          </div>
        </dl>
      )}

      {!editing && (
        <div className="mt-6 flex gap-3 border-t border-line pt-6">
          <button
            onClick={() => setEditing(true)}
            className="focus-ring h-10 rounded-full border border-line px-5 text-sm font-medium text-ink transition hover:bg-paper-2"
          >
            Edit name
          </button>
          <button
            onClick={handleLogout}
            className="focus-ring h-10 rounded-full px-5 text-sm font-medium text-danger transition hover:bg-danger/5"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
