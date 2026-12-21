"use client";

import { SendHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { FilePicker } from "@/components/file-picker";
import type { FormState } from "@/lib/form";

type Props = {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  /** Sent with the message. */
  hidden: Record<string, string>;
  /** Names the box for screen readers. */
  label: string;
  placeholder: string;
  send: string;
  files?: boolean;
  saved?: { id: number; title: string; body: string }[];
};

/** Next keeps pages alive between visits; a new visit by link starts empty. */
export function Composer(props: Props) {
  const { bfcacheId } = useRouter();
  return <Form key={bfcacheId} {...props} />;
}

function Form({ action, hidden, label, placeholder, send, files, saved = [] }: Props) {
  const [state, run, busy] = useActionState(action, {});
  const [waiting, setWaiting] = useState(false);
  const text = useRef<HTMLTextAreaElement>(null);

  // Submitted by hand: a form `action` would clear what was typed when it fails.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const uploading = Boolean(event.currentTarget.querySelector("[data-uploading]"));
    setWaiting(uploading);
    if (uploading) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => run(data));
  }

  function keys(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends with a keyboard; on touch screens it makes a new line.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || matchMedia("(pointer: coarse)").matches) return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }

  function insert(id: string) {
    const reply = saved.find((r) => String(r.id) === id);
    const box = text.current;
    if (!reply || !box) return;
    box.value = box.value ? `${box.value}\n\n${reply.body}` : reply.body;
    box.focus();
  }

  return (
    <form onSubmit={submit} className="space-y-1">
      {Object.entries(hidden).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      {state.error && <p role="alert" className="px-2 text-sm text-danger">{state.error}</p>}
      {waiting && <p role="alert" className="px-2 text-sm text-danger">A file is still uploading. Send again when it has finished.</p>}
      {/* A new key after each send empties the box and the files. */}
      <div key={state.sent ?? 0} className="flex items-end gap-1.5">
        {files && <FilePicker compact />}
        <div className="flex min-w-0 flex-1 items-end rounded-[1.25rem] bg-muted pr-1 focus-within:outline-2 focus-within:outline-ring">
          <textarea
            ref={text}
            name="body"
            required
            rows={1}
            maxLength={10000}
            aria-label={label}
            placeholder={placeholder}
            onKeyDown={keys}
            className="field-sizing-content max-h-40 min-h-9 min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-[0.9375rem] leading-snug outline-none"
          />
          {saved.length > 0 && (
            <select aria-label="Insert a saved reply" value="" onChange={(e) => insert(e.target.value)} className="mb-1 h-7 w-20 shrink-0 rounded-full bg-surface px-2 text-xs">
              <option value="" disabled>Saved…</option>
              {saved.map((reply) => <option key={reply.id} value={reply.id}>{reply.title}</option>)}
            </select>
          )}
        </div>
        <button type="submit" disabled={busy} aria-label={send} data-tip={send} data-tip-side="top-end" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground transition hover:brightness-110 active:scale-95 disabled:opacity-60">
          <SendHorizontal aria-hidden className="size-4" />
        </button>
      </div>
      <p role="status" className="sr-only">{!state.error && state.sent ? "Sent." : ""}</p>
    </form>
  );
}
