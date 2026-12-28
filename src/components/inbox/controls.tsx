"use client";

import { ask } from "@/components/ui/ask";
import { Check, ChevronDown, CircleDot, PanelRight, RotateCcw, Trash2, UserPlus, X, Zap } from "lucide-react";
import { startTransition, useActionState, useId, useState, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { iconButton, quietField, toolButton } from "@/components/ui/styles";
import { bulkChange, changeTicket, deleteTicket } from "@/app/team/actions";
import { Avatar } from "@/components/ui/avatar";
import { initials } from "@/lib/tickets/thread";
import { Menu } from "@/components/ui/menu";
import type { Option } from "@/components/ui/select";
import { handOverQuestion, PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/lib/tickets/rules";

const formOf = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
};

/** True when nothing is lost, or they agree to lose it: for `ownOnly` people, one given away is gone. */
const mayAssign = async (ownOnly: boolean, me: string, value: string, people: Option[]) =>
  !ownOnly || value === me || (await ask(handOverQuestion(1, value ? (people.find((person) => person.value === value)?.label ?? value) : null), { yes: "Hand over" }));

type FieldProps = {
  ticketId: number;
  field: "status" | "priority" | "assignee" | "topicId";
  label: string;
  value: string;
  options: Option[];
  /** Offered as "Assign to me" when someone else, or nobody, has it. */
  me?: string;
  ownOnly?: boolean;
};

/** Saves as soon as something is picked. */
export function FieldSelect({ ticketId, field, label, value, options, me, ownOnly = false }: FieldProps) {
  const [state, run, busy] = useActionState(changeTicket, {});
  const save = (next: string) => startTransition(() => run(formOf({ id: String(ticketId), field, value: next, seen: value })));
  const shown = options.find((option) => option.value === value)?.label ?? value;
  return (
    <div className="relative">
      <Menu
        label={`${label}: ${shown}`}
        value={value}
        items={options}
        onPick={async (next) => next !== value && (!me || (await mayAssign(ownOnly, me, next, options))) && save(next)}
        disabled={busy}
        className="flex items-center gap-2 rounded-control py-1 hover:bg-tint"
        trigger={
          <>
            <span className="w-16 shrink-0 text-xs text-muted-foreground">{label}</span>
            <span className="min-w-0 flex-1 truncate text-sm font-medium">{shown}</span>
            <ChevronDown aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
          </>
        }
      />
      {me && value !== me && (
        <button type="button" disabled={busy} onClick={() => save(me)} className="ml-16 pl-2 rounded-control text-xs font-semibold text-brand">
          Assign to me
        </button>
      )}
      {state.error && <p role="alert" className="text-xs text-danger">{state.error}</p>}
    </div>
  );
}

export function TagEditor({ ticketId, tags, all }: { ticketId: number; tags: { id: number; name: string }[]; all: string[] }) {
  const [state, run, busy] = useActionState(bulkChange, {});
  const [name, setName] = useState("");
  const list = useId();
  const change = (field: string, value: string) => startTransition(() => run(formOf({ id: String(ticketId), field, value })));
  return (
    <div className="space-y-2">
      <ul className="flex flex-wrap gap-1">
        {tags.map((tag) => (
          <li key={tag.id} className="flex items-center gap-1 rounded-control bg-muted px-2 py-1 text-xs">
            {tag.name}
            <button type="button" disabled={busy} aria-label={`Remove tag ${tag.name}`} data-tip="Remove tag" onClick={() => change("removeTag", String(tag.id))} className="rounded-control">
              <X aria-hidden className="size-3" />
            </button>
          </li>
        ))}
        {tags.length === 0 && <li className="text-xs text-muted-foreground">No tags yet.</li>}
      </ul>
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) { change("addTag", name); setName(""); } }} className="flex gap-1">
        <input value={name} onChange={(e) => setName(e.target.value)} list={list} maxLength={30} autoComplete="off" aria-label="New tag" placeholder="Add a tag…" className={quietField} />
        <datalist id={list}>{all.map((tag) => <option key={tag} value={tag} />)}</datalist>
        <button type="submit" disabled={busy} className={buttonClass("quiet", false, "sm")}>Add</button>
      </form>
      {state.error && <p role="alert" className="text-xs text-danger">{state.error}</p>}
    </div>
  );
}

type ToolbarProps = {
  ticketId: number;
  status: string;
  priority: string;
  assignee: string;
  me: string;
  ownOnly: boolean;
  people: Option[];
  /** Only admins may delete. */
  canDelete?: boolean;
};

/** Phones have room for a tool's name or its icon, and the name says more. */
const toolIcon = "size-4.5 max-sm:hidden";

/** The actions above the conversation. */
function Toolbar({ ticketId, status, priority, assignee, me, ownOnly, people, canDelete }: ToolbarProps) {
  const [state, run, busy] = useActionState(changeTicket, {});
  const save = (field: string, value: string, seen: string) => value !== seen && startTransition(() => run(formOf({ id: String(ticketId), field, value, seen })));
  const [removed, remove, removing] = useActionState(deleteTicket, {});
  const name = people.find((person) => person.value === assignee)?.label ?? assignee;
  const solved = status === "solved" || status === "closed";
  return (
    <>
      <button type="button" disabled={busy} onClick={() => save("status", solved ? "open" : "solved", status)} className={toolButton}>
        {solved ? <RotateCcw aria-hidden className={toolIcon} /> : <Check aria-hidden className={toolIcon} />}
        {solved ? "Reopen" : "Solve"}
      </button>
      <Menu label="Status" value={status} items={STATUS_OPTIONS} onPick={(value) => save("status", value, status)} disabled={busy} className={toolButton} panel="left-3 w-56" trigger={<><CircleDot aria-hidden className={toolIcon} />Status</>} />
      <Menu label="Priority" value={priority} items={PRIORITY_OPTIONS} onPick={(value) => save("priority", value, priority)} disabled={busy} className={`${toolButton} ${priority === "urgent" ? "max-sm:text-danger" : ""}`} panel="left-3 w-56" trigger={<><Zap aria-hidden className={`${toolIcon} ${priority === "urgent" ? "text-danger" : ""}`} />Priority</>} />
      <span className="ml-auto" />
      {state.error && <p role="alert" className="text-xs text-danger">{state.error}</p>}
      <Menu
        label={assignee ? `${initials(name)} ${name}, assignee` : "Assign ticket"}
        value={assignee}
        items={people}
        onPick={async (value) => value !== assignee && (await mayAssign(ownOnly, me, value, people)) && save("assignee", value, assignee)}
        disabled={busy}
        panel="right-3 w-64"
        tip={assignee ? `Assigned to ${name}` : "Assign ticket"}
        tipSide="end"
        className="flex h-8 items-center gap-2 rounded-full border border-border px-2 text-xs font-medium hover:bg-tint"
        trigger={
          <>
            {assignee ? <Avatar name={name} className="size-5 text-2xs" /> : <UserPlus aria-hidden className="size-4" />}
            {assignee && " "}
            <span className="max-w-24 truncate @max-lg:sr-only">{assignee ? name : "Assign"}</span>
          </>
        }
      />
      {canDelete && (
        <button
          type="button"
          disabled={removing}
          aria-label="Delete ticket"
          data-tip="Delete ticket"
          data-tip-side="end"
          onClick={async () => (await ask(`Delete ticket #${ticketId} for good? Its messages, files and notes are removed for everyone, and this cannot be undone.`, { yes: "Delete", danger: true })) && startTransition(() => remove(formOf({ id: String(ticketId) })))}
          className={`${iconButton} hover:bg-danger/10 hover:text-danger`}
        >
          <Trash2 aria-hidden className="size-4.5" />
        </button>
      )}
      {removed.error && <p role="alert" className="text-xs text-danger">{removed.error}</p>}
    </>
  );
}

/** Toolbar, then the conversation. Details open beside it on wide screens, in its place on narrow ones. */
export function TicketColumns({ back, close, actions, thread, composer, details }: { back: ReactNode; close: ReactNode; actions: ToolbarProps; thread: ReactNode; composer: ReactNode; details: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`grid h-[calc(100dvh-5.75rem)] min-h-0 min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] md:h-[calc(100dvh-3rem)] transition-[grid-template-columns] duration-200 lg:h-auto ${open ? "xl:grid-cols-[minmax(0,1fr)_17rem]" : "xl:grid-cols-[minmax(0,1fr)_0rem]"}`}>
      <div className="@container relative z-20 flex min-w-0 items-center gap-1 border-b border-border bg-surface px-3 py-2">
        {back}
        <Toolbar {...actions} />
        <button type="button" aria-expanded={open} aria-label="Ticket details and tags" data-tip="Details and tags" data-tip-side="end" onClick={() => setOpen(!open)} className={`${iconButton} ${open ? "bg-tint text-brand" : ""}`}>
          <PanelRight aria-hidden className="size-4.5" />
        </button>
        {close}
      </div>
      {/* Hidden, not removed, so a half written answer is not lost. */}
      <div className={`col-start-1 row-start-2 flex min-h-0 flex-col ${open ? "max-xl:hidden" : ""}`}>
        {thread}
        {composer}
      </div>
      <aside aria-label="Ticket details" className={`col-start-1 row-start-2 min-h-0 overflow-x-hidden overflow-y-auto bg-surface transition-[visibility] duration-200 xl:col-start-2 xl:row-span-2 xl:row-start-1 ${open ? "" : "invisible max-xl:hidden"}`}>
        {/* A fixed width, so the text does not wrap again and again while the column slides. */}
        <div className="min-h-full xl:w-68 xl:border-l xl:border-border">{details}</div>
      </aside>
    </div>
  );
}
