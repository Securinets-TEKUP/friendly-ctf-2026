"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Captcha from "./Captcha";

export default function RegisterForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [captcha, setCaptcha] = useState({
    token: "",
    answer: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          password,
          captchaToken: captcha.token,
          captchaAnswer: captcha.answer,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Couldn't reach server");
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5"
    >
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <div>
        <label
          htmlFor="name"
          className="mb-1.5 block text-sm font-medium text-ink"
        >
          Username
        </label>
        <input
          id="name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="focus-ring h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
          placeholder="username"
        />
      </div>

      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block text-sm font-medium text-ink"
        >
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="focus-ring h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink"
          placeholder="you@example.com"
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="mb-1.5 block text-sm font-medium text-ink"
        >
          Password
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

      <Captcha onChange={setCaptcha} />

      <button
        type="submit"
        disabled={loading}
        className="focus-ring mt-2 h-11 rounded-full bg-ink text-sm font-medium text-paper transition hover:bg-ink-2 disabled:opacity-60"
      >
        {loading ? "Charting your route…" : "Start your route"}
      </button>

      <p className="text-center text-sm text-ink/60">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-ink underline decoration-dotted underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}