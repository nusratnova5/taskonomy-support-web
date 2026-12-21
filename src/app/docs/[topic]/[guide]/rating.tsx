"use client";

import { useState, useTransition } from "react";
import { rate } from "./actions";

export function Rating({ articleId }: { articleId: number }) {
  const [message, setMessage] = useState("");
  const [busy, startTransition] = useTransition();

  const vote = (helpful: boolean) =>
    startTransition(async () => {
      try {
        setMessage((await rate(articleId, helpful)) ? "Thanks for your feedback." : "We could not save that.");
      } catch {
        setMessage("We could not save that.");
      }
    });

  return (
    <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-border pt-6">
      <p>Was this helpful?</p>
      {[true, false].map((helpful) => (
        <button key={String(helpful)} type="button" disabled={busy} onClick={() => vote(helpful)} className="rounded-md border border-border px-4 py-2">
          {helpful ? "Yes" : "No"}
        </button>
      ))}
      <p role="status" className="text-muted-foreground">{message}</p>
    </div>
  );
}
