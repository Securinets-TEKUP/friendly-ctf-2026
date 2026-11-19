"use client";

import { useEffect, useState, useCallback } from "react";

type CaptchaProps = {
  onChange: (data: { token: string; answer: string }) => void;
};

export default function Captcha({ onChange }: CaptchaProps) {
  const [question, setQuestion] = useState<string>("");
  const [token, setToken] = useState<string>("");
  const [answer, setAnswer] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const fetchCaptcha = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/captcha");
      const data = await res.json();
      setQuestion(data.question);
      setToken(data.token);
      setAnswer("");
      onChange({ token: data.token, answer: "" });
    } finally {
      setLoading(false);
    }
  }, [onChange]);

  useEffect(() => {
    fetchCaptcha();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <label htmlFor="captcha-answer" className="mb-1.5 block text-sm font-medium text-ink">
        Quick check — solve this
      </label>
      <div className="flex items-center gap-3">
        <div className="flex h-11 min-w-16 items-center justify-center rounded-lg border border-line bg-paper-2 px-4 font-mono text-sm text-ink">
          {loading ? "···" : `${question} =`}
        </div>
        <input
          id="captcha-answer"
          type="text"
          inputMode="numeric"
          required
          value={answer}
          onChange={(e) => {
            setAnswer(e.target.value);
            onChange({ token, answer: e.target.value });
          }}
          className="focus-ring h-11 w-24 rounded-lg border border-line bg-white px-3 text-sm text-ink"
          placeholder="?"
        />
        <button
          type="button"
          onClick={fetchCaptcha}
          className="focus-ring text-sm text-ink/50 underline decoration-dotted underline-offset-4 transition hover:text-ink"
        >
          new one
        </button>
      </div>
    </div>
  );
}
