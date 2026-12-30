"use client";

import { ask } from "@/components/ui/ask";
import Link from "next/link";
import { startTransition, useActionState, useId, useState } from "react";
import { Zap } from "lucide-react";
import { chip } from "@/components/ui/styles";
import { bulkChange } from "@/app/team/actions";
import { Avatar } from "@/components/ui/avatar";
import { Menu } from "@/components/ui/menu";
import type { FormState } from "@/lib/form";
import type { Option } from "@/components/ui/select";
import { handOverQuestion, PRIORITY_LABEL, PRIORITY_OPTIONS, STATUS_OPTIONS, TEAM_STATUS_LABEL, type Priority, type Status } from "@/lib/tickets/rules";

type ListRow = {
  id: number;
  href: string;
  subject: string;
  customer: string;
  status: Status;
  priority: Priority;
  /** A name, not an address. */
  assignee: string | null;
  age: string;
  isPublic: boolean;
  tags: { id: number; name: string }[];
  current: boolean;
  preview: string;
  /** A customer wrote something this reader has not seen. */
  unread: boolean;
};

type Props = {
  rows: ListRow[];
  people: Option[];
  tags: { id: number; name: string }[];
  me: string;
  /** They see only their own tickets, so one given away is gone for them. */
  ownOnly: boolean;
};

const control = chip();

export function BulkList({ rows, people, tags, me, ownOnly }: Props) {
  const [picked, setPicked] = useState<number[]>([]);
  const [tag, setTag] = useState("");
  const tagList = useId();
  const [state, run, busy] = useActionState(async (previous: FormState, data: FormData) => {
    const result = await bulkChange(previous, data);
    if (!result.error) {
      setPicked([]);
      setTag("");
    }
    return result;
  }, {});
  // Only what is still on screen: a changed ticket can leave the view.
  const chosen = picked.filter((id) => rows.some((row) => row.id === id));

  async function apply(field: string, value: string) {
    // Solving emails each customer, so a slip across many tickets cannot be taken back.
    const last = field === "status" && (value === "solved" || value === "closed");
    if (last && !(await ask(`Set ${chosen.length} ${chosen.length === 1 ? "ticket" : "tickets"} to ${TEAM_STATUS_LABEL[value as Status]}?`, { yes: TEAM_STATUS_LABEL[value as Status] }))) return;
    const to = people.find((person) => person.value === value)?.label ?? null;
    if (ownOnly && field === "assignee" && value !== me && !(await ask(handOverQuestion(chosen.length, to), { yes: "Hand over" }))) return;
    const data = new FormData();
    chosen.forEach((id) => data.append("id", String(id)));
    data.set("field", field);
    data.set("value", value);
    const open = rows.find((row) => row.current);
    if (open) data.set("open", String(open.id));
    startTransition(() => run(data));
  }

  const action = (field: string, label: string, items: Option[]) => (
    <Menu label={label} items={items} onPick={(value) => apply(field, value)} disabled={busy} trigger={label} className={control} />
  );
  // Never more than a bulk change takes.
  const all = rows.slice(0, 50).map((row) => row.id);

  const urgent = rows.filter((row) => row.priority === "urgent");
  const item = (row: ListRow) => (
    // On the tinted open row, green labels sit on a plain surface: on a second tint they are too faint in the dark theme.
    <li key={row.id} className={`group relative flex items-start gap-3 rounded-field px-3 py-3 transition-colors duration-[120ms] ${row.current ? "bg-tint before:absolute before:inset-y-3 before:left-0 before:w-1 before:rounded-full before:bg-brand [&_.bg-tint]:bg-surface" : "hover:bg-muted"}`}>
      {/* The avatar is the tick box: it shows one on hover, focus, or once picking has begun, and always on touch screens, which cannot hover. */}
      <label className="relative mt-1 flex size-9 shrink-0 cursor-pointer items-center justify-center">
        <Avatar name={row.customer} className={`size-9 text-xs ${chosen.length ? "invisible" : "group-focus-within:invisible group-hover:invisible pointer-coarse:invisible"}`} />
        <input
          type="checkbox"
          className={`absolute size-4 cursor-pointer rounded-control accent-brand pointer-coarse:size-5 ${chosen.length ? "" : "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"}`}
          aria-label={`Select ticket ${row.id}`}
          checked={chosen.includes(row.id)}
          onChange={(e) => setPicked(e.target.checked ? [...chosen, row.id] : chosen.filter((id) => id !== row.id))}
        />
      </label>
      <Link href={row.href} data-row aria-current={row.current ? "page" : undefined} scroll={false} className="block min-w-0 flex-1 rounded-control text-sm leading-snug">
        <span className="flex items-baseline gap-2">
          {row.unread && <span className="sr-only">Unread.</span>}
          <span className={`min-w-0 flex-1 truncate text-sm ${row.unread ? "font-bold" : ""}`}>{row.customer}</span>
          <span className={`shrink-0 text-xs ${row.unread ? "font-semibold text-brand" : "text-muted-foreground"}`}>{row.age}</span>
        </span>
        <span className={`block truncate ${row.unread ? "font-bold" : ""}`}>{row.subject}</span>
        <span className="block truncate text-muted-foreground">{row.preview}</span>
        <span className="mt-2 flex items-center gap-2 overflow-hidden text-xs whitespace-nowrap">
          <span className="sr-only">{PRIORITY_LABEL[row.priority]} priority.</span>
          {row.isPublic && <span className="rounded-full bg-tint px-2 py-1 font-semibold text-brand">Public</span>}
          {row.status !== "open" && <span className="rounded-full border border-border px-2 py-1">{TEAM_STATUS_LABEL[row.status]}</span>}
          {row.tags.map((t) => <span key={t.id} className="rounded-full bg-muted px-2 py-1">{t.name}</span>)}
          <span className="ml-auto text-muted-foreground">#{row.id} · {row.assignee ?? "Unassigned"}</span>
        </span>
      </Link>
    </li>
  );

  return (
    <>
      <p role="status" className="px-3 text-xs text-muted-foreground empty:hidden">{state.error ? "" : state.message}</p>
      {state.error && <p role="alert" className="px-3 text-sm text-danger">{state.error}</p>}
      {rows.length > 0 && (
        <div className="relative flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-border px-2 py-1.5 text-xs">
          {/* Same inset and 36px box as the rows' avatars, so the ticks line up down the list. */}
          <label className="flex min-h-9 cursor-pointer items-center gap-3 px-3 leading-none">
            <span className="flex size-9 shrink-0 items-center justify-center">
              <input type="checkbox" className="size-4 accent-brand pointer-coarse:size-5" checked={chosen.length >= all.length} onChange={(e) => setPicked(e.target.checked ? all : [])} />
            </span>
            {chosen.length ? `${chosen.length} selected` : "Select all"}
          </label>
          {chosen.length > 0 && (
            <>
              {action("assignee", "Assign", [{ value: "", label: "Nobody" }, ...people])}
              {action("status", "Status", STATUS_OPTIONS)}
              {action("priority", "Priority", PRIORITY_OPTIONS)}
              <form onSubmit={(e) => { e.preventDefault(); if (tag.trim()) apply("addTag", tag); }} className="flex gap-1">
                <input value={tag} onChange={(e) => setTag(e.target.value)} list={tagList} autoComplete="off" maxLength={30} aria-label="Tag to add" placeholder="Add tag…" className={`${control} w-24`} />
                <datalist id={tagList}>{tags.map((t) => <option key={t.id} value={t.name} />)}</datalist>
              </form>
              {tags.length > 0 && action("removeTag", "Remove tag", tags.map((t) => ({ value: String(t.id), label: t.name })))}
            </>
          )}
        </div>
      )}
      {urgent.length > 0 && (
        <div className="m-2 rounded-panel bg-warning/10 p-1">
          <h2 className="flex items-center gap-2 px-2 py-1 text-xs font-semibold">
            <Zap aria-hidden className="size-3.5 text-warning" /> Urgent
          </h2>
          <ul className="space-y-1">{urgent.map(item)}</ul>
        </div>
      )}
      <ul className="space-y-1 px-2 py-2">{rows.filter((row) => row.priority !== "urgent").map(item)}</ul>
    </>
  );
}
