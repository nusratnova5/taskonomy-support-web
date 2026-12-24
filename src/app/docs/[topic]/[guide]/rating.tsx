"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { field } from "@/components/form-styles";
import { buttonClass } from "@/components/ui/button";
import { link, sectionGap } from "@/components/ui/styles";
import { HELP } from "@/lib/site";
import { explain, rate } from "./actions";

const FAILED = "We could not save that. Please try again.";

export function Rating({ articleId }: { articleId: number }) {
  const [message, setMessage] = useState("");
  /** Asked after a "No", until it is answered. */
  const [asking, setAsking] = useState(false);
  const [busy, startTransition] = useTransition();

  const vote = (helpful: boolean) =>
    startTransition(async () => {
      const saved = await rate(articleId, helpful).catch(() => false);
      setAsking(saved && !helpful);
      setMessage(!saved ? FAILED : helpful ? "Thanks for telling us." : "");
    });

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("comment"));
    startTransition(async () => {
      const saved = await explain(articleId, text).catch(() => false);
      if (saved) setAsking(false);
      setMessage(saved ? "Thank you. We will use this to improve the guide." : FAILED);
    });
  }

  return (
    <div className={`${sectionGap} rounded-panel border border-border bg-surface p-6`}>
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-semibold">Was this helpful?</p>
        {[true, false].map((helpful) => (
          <button key={String(helpful)} type="button" disabled={busy} onClick={() => vote(helpful)} className={buttonClass("secondary")}>
            {helpful ? "Yes" : "No"}
          </button>
        ))}
      </div>
      {asking && (
        <form onSubmit={send} className="mt-4 space-y-3">
          <label className="block">
            Sorry about that. What was missing or unclear?
            <textarea name="comment" required rows={3} maxLength={1000} className={field} />
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" disabled={busy} className={buttonClass("secondary")}>Send feedback</button>
            <p className="text-sm text-muted-foreground">We cannot reply to this. Need an answer? <Link href={HELP} className={link}>Get help</Link>.</p>
          </div>
        </form>
      )}
      <p role="status" className="mt-3 text-muted-foreground empty:hidden">{message}</p>
    </div>
  );
}
