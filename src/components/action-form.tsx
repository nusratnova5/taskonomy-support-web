"use client";

import { startTransition, useActionState, type FormEvent, type ReactNode } from "react";
import type { FormState } from "@/lib/form";

type Props = {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  submit: string;
  /** Shown in place of the form's message after it was accepted. */
  done?: string;
  children: ReactNode;
};

export function ActionForm({ action, submit, done, children }: Props) {
  const [state, run, busy] = useActionState(action, {});

  // Submitted by hand: a form `action` would clear what was typed when it fails.
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => run(data));
  }

  return (
    <form key={state.sent ?? 0} onSubmit={send} className="space-y-4">
      {state.error && <p role="alert" className="text-danger">{state.error}</p>}
      <p role="status">{state.sent ? done : ""}</p>
      {children}
      <button type="submit" disabled={busy} className="rounded-md bg-brand px-5 py-2 font-medium text-brand-foreground disabled:opacity-60">
        {busy ? "Sending…" : submit}
      </button>
    </form>
  );
}
