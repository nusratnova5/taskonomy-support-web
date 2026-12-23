"use client";

import { Reply } from "lucide-react";
import { createContext, use, useState, type MouseEvent, type ReactNode } from "react";

type Target = { id: number; name: string };
type Value = { target: Target | null; choose: (target: Target) => void; clear: () => void };

const Context = createContext<Value>({ target: null, choose: () => {}, clear: () => {} });

/** Which message the next reply answers. Around the conversation and the reply box of one ticket. */
export function ReplyTargetProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<Target | null>(null);
  return (
    <Context value={{ target, choose: setTarget, clear: () => setTarget(null) }}>
      <div data-ticket className="contents">{children}</div>
    </Context>
  );
}

export const useReplyTarget = () => use(Context);

export function ReplyToButton({ id, name }: Target) {
  const { choose } = useReplyTarget();
  function pick(event: MouseEvent<HTMLButtonElement>) {
    choose({ id, name });
    const ticket = event.currentTarget.closest("[data-ticket]");
    // An answer is a reply, also when a note was being written. What the note said stays.
    ticket?.querySelector<HTMLElement>("[data-tab=reply]")?.click();
    requestAnimationFrame(() => ticket?.querySelector<HTMLElement>("[data-box=reply] textarea")?.focus());
  }
  return (
    <button type="button" onClick={pick} className="inline-flex items-center gap-1 rounded-control px-2.5 py-1 text-sm font-medium text-muted-foreground transition-colors duration-[120ms] hover:bg-tint hover:text-foreground">
      <Reply aria-hidden className="size-3.5" />
      Reply<span className="sr-only"> to {name}</span>
    </button>
  );
}
