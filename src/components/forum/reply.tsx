"use client";

import { MessageSquare } from "lucide-react";
import { useRef, useState } from "react";
import { ActionForm } from "@/components/action-form";
import { FilePicker } from "@/components/file-picker";
import { field } from "@/components/form-styles";
import { buttonClass } from "@/components/ui/button";
import type { FormAction, FormState } from "@/lib/form";

export type ReplySettings = {
  action: FormAction;
  /** Sent with the reply, to say which ticket. */
  hidden: Record<string, string>;
  files: boolean;
  /** Who will see it. */
  note: string | null;
};

type Props = ReplySettings & {
  /** The reply being answered. Left out for an answer to the question. */
  to?: { id: number; name: string };
  /** Nobody has answered yet, so this adds to one's own question. */
  adding?: boolean;
};

/** A button, and the form it opens on a line of its own. Put it in a row that wraps. */
export function Reply({ action, hidden, files, note, to, adding = false }: Props) {
  const [open, setOpen] = useState(false);
  // Once opened it stays, hidden, so closing it does not lose what was typed. Posting empties it.
  const [started, setStarted] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [posted, setPosted] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const label = to ? `Reply to ${to.name}` : adding ? "Add more details" : "Write a reply";

  async function send(state: FormState, data: FormData) {
    const result = await action(state, data);
    if (!result.error) {
      setOpen(false);
      setPosted(true);
      button.current?.focus();
    }
    return result;
  }

  function toggle() {
    setOpen(!open);
    setStarted(true);
    if (open) return;
    requestAnimationFrame(async () => {
      // Focus straight away, for typing, but scroll only once the form has its full height.
      box.current?.querySelector("textarea")?.focus({ preventScroll: true });
      await Promise.allSettled(box.current?.getAnimations().map((animation) => animation.finished) ?? []);
      box.current?.scrollIntoView({ block: "nearest" });
    });
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        onClick={toggle}
        className={to ? "inline-flex h-8 items-center gap-2 rounded-control px-2 text-sm text-muted-foreground transition-colors duration-[120ms] hover:bg-tint hover:text-foreground" : buttonClass(adding ? "secondary" : "primary")}
      >
        {to && <MessageSquare aria-hidden className="size-4" />}
        {to ? <>Reply<span className="sr-only"> to {to.name}</span></> : label}
      </button>
      <span role="status" className={to ? "sr-only" : "text-sm text-muted-foreground empty:hidden"}>{posted && !open ? "Sent." : ""}</span>
      {started && (
        <div ref={box} hidden={!open} className="unfold order-3 basis-full scroll-my-4">
          <div className="mt-2 rounded-field border border-border bg-background p-4">
            <ActionForm action={send} submit={adding ? "Add" : "Send reply"}>
              {Object.entries(hidden).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
              {to && <input type="hidden" name="parentId" value={to.id} />}
              <label className="block">
                {to ? `Replying to ${to.name}` : adding ? "What would you like to add?" : "Your reply"}
                <textarea name="body" required rows={4} maxLength={10000} className={field} />
              </label>
              {files && <FilePicker />}
              {note && <p className="text-sm text-muted-foreground">{note}</p>}
            </ActionForm>
          </div>
        </div>
      )}
    </>
  );
}
