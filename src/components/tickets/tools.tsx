"use client";

import { startTransition, useActionState } from "react";
import { setMyTicketVisibility } from "@/app/tickets/actions";
import { ask } from "@/components/ui/ask";
import type { Visibility } from "@/lib/tickets/rules";

type Props = { id: number; visibility: Visibility; /** On the list: stay there and update the row, rather than going to the ticket. */ stay?: boolean };

/** The asker shares their own ticket on the community page, or keeps it private. */
export function TicketTools({ id, visibility, stay = false }: Props) {
  const [state, share, sharing] = useActionState(setMyTicketVisibility, {});
  const isPublic = visibility === "public";

  async function toggle() {
    const question = isPublic
      ? "Make this ticket private? It leaves the community page, and only you and our team can see it. You can make it public again later."
      : "Make this ticket public? It appears on the community page, and everyone can read it and reply. Our team's replies become public too. You can make it private again later.";
    if (!(await ask(question, { yes: isPublic ? "Make private" : "Make public" }))) return;
    const data = new FormData();
    data.set("id", String(id));
    data.set("to", isPublic ? "private" : "public");
    if (stay) data.set("stay", "1");
    startTransition(() => share(data));
  }

  return (
    <div className="flex shrink-0 items-center gap-1">
      {state.error && <span role="alert" className="mr-1 max-w-48 text-xs text-danger">{state.error}</span>}
      <button
        type="button"
        role="switch"
        aria-checked={isPublic}
        aria-label="Show on the community page"
        data-tip={isPublic ? "Public: click to make private" : "Private: click to make public"}
        disabled={sharing}
        onClick={toggle}
        className="mr-1 flex items-center gap-2 rounded-control px-1 py-1 text-xs font-medium text-muted-foreground disabled:opacity-60"
      >
        <span className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors duration-[120ms] ${isPublic ? "border-brand bg-brand" : "border-input bg-muted"}`}>
          <span className={`absolute top-0.5 left-0.5 size-3.5 rounded-full transition-transform duration-[120ms] ${isPublic ? "translate-x-4 bg-brand-foreground" : "bg-input"}`} />
        </span>
        <span className="w-12 text-left">{isPublic ? "Public" : "Private"}</span>
      </button>
    </div>
  );
}
