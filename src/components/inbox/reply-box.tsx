"use client";

import { useRef, useState } from "react";
import { sendAgentReply } from "@/app/admin/actions";
import { ActionForm } from "@/components/action-form";
import { FilePicker } from "@/components/file-picker";
import { field } from "@/components/form-styles";

type Saved = { id: number; title: string; body: string };
type Kind = "reply" | "note";

function Box({ kind, ticketId, saved }: { kind: Kind; ticketId: number; saved: Saved[] }) {
  const text = useRef<HTMLTextAreaElement>(null);

  function insert(id: string) {
    const reply = saved.find((r) => String(r.id) === id);
    const box = text.current;
    if (!reply || !box) return;
    box.value = box.value ? `${box.value}\n\n${reply.body}` : reply.body;
    box.focus();
  }

  return (
    <ActionForm action={sendAgentReply} submit={kind === "note" ? "Add note" : "Send reply"} done="Saved.">
      <input type="hidden" name="id" value={ticketId} />
      {kind === "note" && <input type="hidden" name="internal" value="on" />}
      {saved.length > 0 && (
        <select aria-label="Insert a saved reply" defaultValue="" onChange={(e) => { insert(e.target.value); e.target.value = ""; }} className={field}>
          <option value="">Insert a saved reply…</option>
          {saved.map((reply) => <option key={reply.id} value={reply.id}>{reply.title}</option>)}
        </select>
      )}
      <textarea
        ref={text}
        name="body"
        required
        rows={4}
        maxLength={10000}
        aria-label={kind === "note" ? "Team note" : "Reply to the customer"}
        placeholder={kind === "note" ? "Only your team sees this…" : "Write to the customer…"}
        className={field}
      />
      {kind === "reply" && <FilePicker />}
    </ActionForm>
  );
}

const TABS: [Kind, string][] = [["reply", "Reply"], ["note", "Team note"]];

/** Both stay mounted, so switching tabs loses nothing. */
export function ReplyBox({ ticketId, saved }: { ticketId: number; saved: Saved[] }) {
  const [kind, setKind] = useState<Kind>("reply");
  return (
    <div className={`rounded-panel border p-3 ${kind === "note" ? "border-dashed border-warning bg-warning/10" : "border-border bg-surface"}`}>
      <div role="tablist" aria-label="Answer" className="mb-3 flex gap-1 text-sm">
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
            className={`rounded-control px-3 py-1.5 font-medium ${kind === name ? "bg-tint text-brand" : "text-muted-foreground hover:bg-muted"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {TABS.map(([name]) => (
        <div key={name} role="tabpanel" id={`box-${name}-${ticketId}`} aria-labelledby={`tab-${name}-${ticketId}`} data-box={name} hidden={kind !== name}>
          <Box kind={name} ticketId={ticketId} saved={saved} />
        </div>
      ))}
    </div>
  );
}
