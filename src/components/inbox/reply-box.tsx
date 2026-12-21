"use client";

import { useState } from "react";
import { sendAgentReply } from "@/app/admin/actions";
import { Composer } from "@/components/composer";

type Saved = { id: number; title: string; body: string };
type Kind = "reply" | "note";

const TABS: [Kind, string][] = [["reply", "Reply"], ["note", "Team note"]];

/** Both stay mounted, so switching tabs loses nothing. */
export function ReplyBox({ ticketId, saved }: { ticketId: number; saved: Saved[] }) {
  const [kind, setKind] = useState<Kind>("reply");
  return (
    <div className={`shrink-0 border-t px-2 pt-1 pb-2 ${kind === "note" ? "border-dashed border-warning bg-warning/10" : "border-border"}`}>
      <div role="tablist" aria-label="Answer" className="mb-1 flex gap-1 text-xs">
        {TABS.map(([name, label]) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`tab-${name}-${ticketId}`}
            aria-selected={kind === name}
            aria-controls={`box-${name}-${ticketId}`}
            tabIndex={kind === name ? 0 : -1}
            data-tab={name}
            onClick={() => setKind(name)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
              const other = name === "reply" ? "note" : "reply";
              setKind(other);
              document.getElementById(`tab-${other}-${ticketId}`)?.focus();
            }}
            className={`rounded-full px-3 py-1 font-semibold ${kind === name ? "bg-tint text-brand" : "text-muted-foreground hover:bg-muted"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {TABS.map(([name]) => (
        <div key={name} role="tabpanel" id={`box-${name}-${ticketId}`} aria-labelledby={`tab-${name}-${ticketId}`} data-box={name} hidden={kind !== name}>
          <Composer
            action={sendAgentReply}
            hidden={name === "note" ? { id: String(ticketId), internal: "on" } : { id: String(ticketId) }}
            label={name === "note" ? "Team note" : "Reply to the customer"}
            placeholder={name === "note" ? "Note for your team…" : "Write a reply…"}
            send={name === "note" ? "Add note" : "Send reply"}
            files={name === "reply"}
            saved={saved}
          />
        </div>
      ))}
    </div>
  );
}
