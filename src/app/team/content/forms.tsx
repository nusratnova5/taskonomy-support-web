"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { ConfirmForm } from "@/components/confirm-form";
import { buttonClass } from "@/components/ui/button";
import { useFormAction } from "@/components/use-form-action";
import type { FormAction } from "@/lib/form";

type EditorProps = { action: FormAction; children: ReactNode; saved?: boolean };

/** Next keeps pages alive between visits; a new visit by link must start with a fresh form. */
export function EditorForm(props: EditorProps) {
  const { bfcacheId } = useRouter();
  return <Editor key={bfcacheId} {...props} />;
}

function Editor({ action, children, saved }: EditorProps) {
  const { state, busy, form } = useFormAction(action);
  const top = useRef<HTMLFormElement>(null);

  // Save is at the bottom of a long page, and the message at the top: without this it is never seen.
  useEffect(() => {
    if (state.error || saved) top.current?.scrollIntoView();
  }, [state, saved]);

  return (
    <form {...form} ref={top} className="scroll-mt-16 space-y-4">
      {state.error && <p role="alert" className="text-danger">{state.error}</p>}
      <p role="status" className="empty:m-0">{saved && !state.error ? "Saved." : ""}</p>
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
    <ConfirmForm action={action} question="Delete this? It cannot be undone." className={className}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={linkClass}>{label}</button>
    </ConfirmForm>
  );
}
