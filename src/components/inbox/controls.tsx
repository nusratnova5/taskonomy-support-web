"use client";

import { X } from "lucide-react";
import { startTransition, useActionState, useState, type ReactNode } from "react";
import { bulkChange, changeTicket } from "@/app/admin/actions";
import { buttonClass } from "@/components/ui/button";

const control = "mt-0.5 block w-full min-w-0 rounded-control border border-input bg-surface px-2 py-1.5 text-sm text-foreground";

const formOf = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
};

type FieldProps = {
  ticketId: number;
  field: "status" | "priority" | "assignee" | "topicId";
  label: string;
  value: string;
  options: [string, string][];
  /** Offered as "Assign to me" when someone else, or nobody, has it. */
  me?: string;
};

/** Saves as soon as something is picked. */
export function FieldSelect({ ticketId, field, label, value, options, me }: FieldProps) {
  const [state, run, busy] = useActionState(changeTicket, {});
  const save = (next: string) => startTransition(() => run(formOf({ id: String(ticketId), field, value: next, seen: value })));
  return (
    <div>
      <label className="block text-xs text-muted-foreground">
        {label}
        {/* Keyed so a refused change goes back to what is stored. */}
        <select key={`${value}-${state.error}`} defaultValue={value} disabled={busy} onChange={(e) => save(e.target.value)} className={control}>
          {options.map(([option, title]) => <option key={option} value={option}>{title}</option>)}
        </select>
      </label>
      {me && value !== me && (
        <button type="button" disabled={busy} onClick={() => save(me)} className="mt-1 rounded-control text-xs font-medium text-brand underline">
          Assign to me
        </button>
      )}
      {state.error && <p role="alert" className="mt-1 text-xs text-danger">{state.error}</p>}
    </div>
  );
}

export function TagEditor({ ticketId, tags, all }: { ticketId: number; tags: { id: number; name: string }[]; all: string[] }) {
  const [state, run, busy] = useActionState(bulkChange, {});
  const [name, setName] = useState("");
  const change = (field: string, value: string) => startTransition(() => run(formOf({ id: String(ticketId), field, value })));
  return (
    <div className="space-y-2">
      <ul className="flex flex-wrap gap-1">
        {tags.map((tag) => (
          <li key={tag.id} className="flex items-center gap-1 rounded-control bg-muted px-2 py-0.5 text-xs">
            {tag.name}
            <button type="button" disabled={busy} aria-label={`Remove tag ${tag.name}`} onClick={() => change("removeTag", String(tag.id))} className="rounded-control">
              <X aria-hidden className="size-3" />
            </button>
          </li>
        ))}
        {tags.length === 0 && <li className="text-xs text-muted-foreground">No tags yet.</li>}
      </ul>
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) { change("addTag", name); setName(""); } }} className="flex gap-1">
        <input value={name} onChange={(e) => setName(e.target.value)} list={`tags-${ticketId}`} maxLength={30} autoComplete="off" aria-label="New tag" placeholder="Add a tag…" className={control} />
        <datalist id={`tags-${ticketId}`}>{all.map((tag) => <option key={tag} value={tag} />)}</datalist>
        <button type="submit" disabled={busy} className={buttonClass("secondary")}>Add</button>
      </form>
      {state.error && <p role="alert" className="text-xs text-danger">{state.error}</p>}
    </div>
  );
}

/** Its own column from 1280px; behind a button below that. */
export function TicketColumns({ thread, details }: { thread: ReactNode; details: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-w-0 flex-col xl:grid xl:min-h-0 xl:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0 xl:overflow-y-auto">
        <div className="flex justify-end px-4 pt-2 xl:hidden">
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={buttonClass("secondary")}>
            {open ? "Hide details" : "Details"}
          </button>
        </div>
        <div className={`xl:hidden ${open ? "border-b border-border" : "hidden"}`}>{open && details}</div>
        {thread}
      </div>
      <aside aria-label="Ticket details" className="hidden border-l border-border xl:block xl:overflow-y-auto">{!open && details}</aside>
    </div>
  );
}
