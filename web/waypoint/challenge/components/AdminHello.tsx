"use client";

import { useEffect, useState } from "react";

export default function AdminHello() {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/flag")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Something went wrong");
          return;
        }
        setMessage(data.message);
      })
      .catch(() => setError("Couldn't reach the server"));
  }, []);

  return (
    <div className="waypoint-card p-6">
      
      <p className="mt-2 text-sm text-ink">
        {error ? (
          <span className="text-danger">{error}</span>
        ) : message ? (
          <span className="text-teal">{message}</span>
        ) : (
          "Calling the endpoint…"
        )}
      </p>
    </div>
  );
}
