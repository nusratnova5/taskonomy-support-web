"use client";

import { useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/button";
import { sectionGap } from "@/components/ui/styles";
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
    <div className={`${sectionGap} flex flex-wrap items-center gap-3 rounded-panel border border-border bg-surface p-6`}>
      <p className="mr-auto font-semibold">Was this helpful?</p>
      {[true, false].map((helpful) => (
        <button key={String(helpful)} type="button" disabled={busy} onClick={() => vote(helpful)} className={buttonClass("secondary")}>
          {helpful ? "Yes" : "No"}
        </button>
      ))}
      <p role="status" className="w-full text-muted-foreground empty:hidden">{message}</p>
    </div>
  );
}
