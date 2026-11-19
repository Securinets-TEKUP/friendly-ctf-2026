"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordForm() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (password !== confirmPassword) {
      setError("Those passwords don't match.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Try again.");
        setLoading(false);
        return;
      }

      setMessage(data.message ?? "Password updated.");
      setLoading(false);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
      setLoading(false);
    }
  }

  if (message) {
    return (
      <div className="flex flex-col gap-4 text-center">
        <p className="rounded-lg border border-teal/30 bg-teal/5 px-4 py-3 text-sm text-teal">
          {message}
        </p>
        <Link href="/login" className="text-sm font-medium text-ink underline decoration-dotted underline-offset-4">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {error && (
        <p role="alert" className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      <div>
        <label htmlFor="token" className="mb-1.5 block text-sm font-medium text-ink">
          Token
        </label>
        <textarea
          id="token"
          required
          value={token}
          onChange={(e) => setToken(e.target.value)}
          rows={3}
          className="focus-ring w-full resize-none rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink"
          placeholder="Paste your token here"
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-ink">
          New password
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="focus-ring h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
          placeholder="At least 8 characters"
        />
      </div>

      <div>
        <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-medium text-ink">
          Confirm new password
        </label>
        <input
          id="confirmPassword"
          type="password"
          required
          minLength={8}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="focus-ring h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
          placeholder="Type it again"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="focus-ring mt-2 h-11 rounded-full bg-ink text-sm font-medium text-paper transition hover:bg-ink-2 disabled:opacity-60"
      >
        {loading ? "Updating…" : "Update password"}
      </button>

      <p className="text-center text-sm text-ink/60">
        Remembered it after all?{" "}
        <Link href="/login" className="font-medium text-ink underline decoration-dotted underline-offset-4">
          Sign in
        </Link>
      </p>
    </form>
  );
}
