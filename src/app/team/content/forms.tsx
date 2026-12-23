"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, type FormEvent, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import type { FormState } from "./actions";

type EditorProps = { action: (state: FormState, data: FormData) => Promise<FormState>; children: ReactNode; saved?: boolean };

/** Next keeps pages alive between visits; a new visit by link must start with a fresh form. */
export function EditorForm(props: EditorProps) {
  const { bfcacheId } = useRouter();
  return <Editor key={bfcacheId} {...props} />;
}

function Editor({ action, children, saved }: EditorProps) {
  const [state, run, busy] = useActionState(action, null);

  // Submitted by hand: a form `action` would clear what was typed when saving fails.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => run(data));
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {state?.error && <p role="alert" className="text-danger">{state.error}</p>}
      <p role="status" className="empty:m-0">{saved && !state ? "Saved." : ""}</p>
      {children}
      <button type="submit" disabled={busy} className={buttonClass()}>
        {busy ? "Saving…" : "Save"}
      </button>
    </form>
  );
}

export function DeleteForm({
  action,
  id,
  label = "Delete",
  className = "mt-6",
  linkClass = "text-danger underline",
}: {
  action: (data: FormData) => Promise<void>;
  id: number;
  label?: ReactNode;
  className?: string;
  linkClass?: string;
}) {
  return (
    <form action={action} onSubmit={(event) => { if (!confirm("Delete this? It cannot be undone.")) event.preventDefault(); }} className={className}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={linkClass}>{label}</button>
    </form>
  );
}
