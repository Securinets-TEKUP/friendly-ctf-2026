"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Captcha from "./Captcha";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [captcha, setCaptcha] = useState({ token: "", answer: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name,
            password,
            captchaToken: captcha.token,
            captchaAnswer: captcha.answer,
          }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Try again.");
        setLoading(false);
        return;
      }

      const next = searchParams.get("next") || "/dashboard";
      router.push(next);
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {error && (
        <p role="alert" className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      <div>
        <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-ink">
          Username
        </label>
        <input
  id="name"
  type="text"
  required
  value={name}
  onChange={(e) => setName(e.target.value)}
  className="focus-ring h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
  placeholder="Username"
  autoComplete="username"
/>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="password" className="block text-sm font-medium text-ink">
            Password
          </label>
          <Link href="/forgot-password" className="text-xs text-ink/50 underline decoration-dotted underline-offset-4 hover:text-ink">
            Forgot it?
          </Link>
        </div>
        <input
          id="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="focus-ring h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
          placeholder="••••••••"
        />
      </div>

      <Captcha onChange={setCaptcha} />

      <button
        type="submit"
        disabled={loading}
        className="focus-ring mt-2 h-11 rounded-full bg-ink text-sm font-medium text-paper transition hover:bg-ink-2 disabled:opacity-60"
      >
        {loading ? "Signing in…" : "Sign in"}
      </button>

      <p className="text-center text-sm text-ink/60">
        New to Waypoint?{" "}
        <Link href="/register" className="font-medium text-ink underline decoration-dotted underline-offset-4">
          Start your route
        </Link>
      </p>
    </form>
  );
}
