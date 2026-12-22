"use client";

import { useActionState } from "react";
import { submitChatContact } from "@/app/chat/actions";
import { buttonClass } from "@/components/ui/button";
import { quietField } from "@/components/ui/styles";

/** Shown to a visitor once the team has been called, so the team can write back if they leave. */
export function ContactForm() {
  const [state, run, busy] = useActionState(submitChatContact, {});
  return (
    <form action={run} className="space-y-2 border-t border-border bg-tint p-3">
      <p className="text-xs text-muted-foreground">So the team can reach you if you leave, tell us who you are.</p>
      {state.error && <p role="alert" className="text-xs text-danger">{state.error}</p>}
      <input name="name" required maxLength={100} autoComplete="name" aria-label="Your name" placeholder="Your name" className={quietField} />
      <input name="email" type="email" required maxLength={200} autoComplete="email" aria-label="Your email" placeholder="Your email" className={quietField} />
      <button type="submit" disabled={busy} className={buttonClass("primary", true, "sm")}>Save</button>
    </form>
  );
}
