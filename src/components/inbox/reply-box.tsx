"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { sendAgentReply } from "@/app/team/actions";
import { Composer } from "@/components/composer";
import type { FormState } from "@/lib/form";
import { useReplyTarget } from "./reply-target";

type Saved = { id: number; title: string; body: string };
type Kind = "reply" | "note";

/** Both stay mounted, so switching tabs loses nothing. */
export function ReplyBox({ ticketId, saved, isPublic, email }: { ticketId: number; saved: Saved[]; isPublic: boolean; email: string }) {
  const [kind, setKind] = useState<Kind>("reply");
  const { target, clear } = useReplyTarget();
  const tabs: [Kind, string][] = [["reply", isPublic ? "Public reply" : "Reply"], ["note", "Team note"]];

  async function reply(state: FormState, data: FormData) {
    const result = await sendAgentReply(state, data);
    if (!result.error) clear();
    return result;
  }

  return (
    <div className={`shrink-0 border-t px-2 pt-1 pb-2 ${kind === "note" ? "border-dashed border-warning bg-warning/10" : "border-border"}`}>
      <div role="tablist" aria-label="Answer" className="mb-1 flex gap-1 text-xs">
        {tabs.map(([name, label]) => (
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
      {tabs.map(([name]) => (
        <div key={name} role="tabpanel" id={`box-${name}-${ticketId}`} aria-labelledby={`tab-${name}-${ticketId}`} data-box={name} hidden={kind !== name}>
          {name === "reply" && !target && (
            <p className="truncate px-2 pb-1 text-xs text-muted-foreground">Your reply is also emailed to {email}.</p>
          )}
          {name === "reply" && target && (
            <p className="flex items-center gap-1 px-2 pb-1 text-xs text-muted-foreground">
              <span className="min-w-0 truncate">Replying to {target.name}</span>
              <button type="button" onClick={clear} aria-label={`Stop replying to ${target.name}`} data-tip="Cancel" data-tip-side="top-start" className="rounded-full p-1 hover:bg-tint">
                <X aria-hidden className="size-3" />
              </button>
            </p>
          )}
          <Composer
            action={name === "note" ? sendAgentReply : reply}
            hidden={name === "note" ? { id: String(ticketId), internal: "on" } : { id: String(ticketId), ...(target && { parentId: String(target.id) }) }}
            label={name === "note" ? "Team note" : isPublic ? "Public reply. Everyone can see it." : "Reply to the customer"}
            placeholder={name === "note" ? "Note for your team…" : isPublic ? "Everyone can see this reply…" : "Write a reply…"}
            send={name === "note" ? "Add note" : "Send reply"}
            files={name === "reply"}
            saved={saved}
          />
        </div>
      ))}
    </div>
  );
}
