"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState, type FormEvent, type ReactNode } from "react";
import type { FormState } from "@/lib/form";

type Props = {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  submit: string;
  /** Shown after success, unless the action sends its own message. */
  done?: string;
  /** Changing it redraws the fields, to show newly saved values. */
  fieldsKey?: string;
  /** Lays the fields and button out in one line. */
  inline?: boolean;
  /** The page was just reached by saving. */
  saved?: boolean;
  children: ReactNode;
};

/** Next keeps pages alive between visits; a new visit by link starts with an empty form. */
export function ActionForm(props: Props) {
  const { bfcacheId } = useRouter();
  return <Form key={bfcacheId} {...props} />;
}

function Form({ action, submit, done, fieldsKey, inline, saved, children }: Props) {
  const [state, run, busy] = useActionState(action, {});
  const [waiting, setWaiting] = useState(false);

  // Submitted by hand: a form `action` would clear what was typed when it fails.
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const uploading = Boolean(event.currentTarget.querySelector("[data-uploading]"));
    setWaiting(uploading);
    if (uploading) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => run(data));
  }

  return (
    <form onSubmit={send} className={inline ? "flex flex-wrap items-center gap-2" : "space-y-4"}>
      {/* Outside the redrawn fields, so screen readers hear changes and focus stays. */}
      {state.error && <p role="alert" className="text-danger">{state.error}</p>}
      <p role="status">{state.error ? "" : state.sent ? (state.message ?? done) : saved ? "Saved." : ""}</p>
      <div key={`${state.sent ?? 0}-${fieldsKey}`} className={inline ? "flex items-center gap-2" : "space-y-4"}>{children}</div>
      {waiting && <p role="alert" className="text-danger">A file is still uploading. Send again when it has finished.</p>}
      <button type="submit" disabled={busy} className="rounded-md bg-brand px-5 py-2 font-medium text-brand-foreground disabled:opacity-60">
        {busy ? "Sending…" : submit}
      </button>
    </form>
  );
}
