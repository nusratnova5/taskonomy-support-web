"use client";

import { chip } from "@/components/ui/styles";
import Link from "next/link";
import { startTransition, useActionState, useId, useState } from "react";
import { bulkChange } from "@/app/team/actions";
import { Avatar } from "@/components/ui/avatar";
import { Zap } from "lucide-react";
import { Menu } from "@/components/ui/menu";
import type { FormState } from "@/lib/form";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, TEAM_STATUS_LABEL, type Priority, type Status } from "@/lib/tickets/rules";

export type ListRow = {
  id: number;
  href: string;
  subject: string;
  customer: string;
  status: Status;
  priority: Priority;
  assignee: string | null;
  age: string;
  isPublic: boolean;
  tags: { id: number; name: string }[];
  current: boolean;
  preview: string;
};

type Props = { rows: ListRow[]; agents: string[]; tags: { id: number; name: string }[] };

const control = chip();

export function BulkList({ rows, agents, tags }: Props) {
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

  function apply(field: string, value: string) {
    // Solving emails each customer, so a slip across many tickets cannot be taken back.
    const last = field === "status" && (value === "solved" || value === "closed");
    if (last && !window.confirm(`Set ${chosen.length} ${chosen.length === 1 ? "ticket" : "tickets"} to ${TEAM_STATUS_LABEL[value as Status]}?`)) return;
    const data = new FormData();
    chosen.forEach((id) => data.append("id", String(id)));
    data.set("field", field);
    data.set("value", value);
    startTransition(() => run(data));
  }

  const action = (field: string, label: string, options: [string, string][]) => (
    <Menu label={label} items={options.map(([value, title]) => ({ value, label: title }))} onPick={(value) => apply(field, value)} disabled={busy} trigger={label} className={control} />
  );
  // Never more than a bulk change takes.
  const all = rows.slice(0, 50).map((row) => row.id);

  const urgent = rows.filter((row) => row.priority === "urgent");
  const item = (row: ListRow) => (
    <li key={row.id} className={`group flex items-start gap-2.5 rounded-field px-2 py-2 ${row.current ? "bg-tint" : "hover:bg-muted"}`}>
      {/* The avatar is the tick box: it shows one on hover, focus, or once picking has begun, and always on touch screens, which cannot hover. */}
      <label className="relative mt-0.5 flex size-9 shrink-0 cursor-pointer items-center justify-center">
        <Avatar name={row.customer} className={`size-9 text-xs ${chosen.length ? "invisible" : "group-focus-within:invisible group-hover:invisible pointer-coarse:invisible"}`} />
        <input
          type="checkbox"
          className={`absolute size-4 pointer-coarse:size-5 ${chosen.length ? "" : "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"}`}
          aria-label={`Select ticket ${row.id}`}
          checked={chosen.includes(row.id)}
          onChange={(e) => setPicked(e.target.checked ? [...chosen, row.id] : chosen.filter((id) => id !== row.id))}
        />
      </label>
      <Link href={row.href} data-row aria-current={row.current ? "page" : undefined} scroll={false} className="block min-w-0 flex-1 rounded-control text-sm leading-snug">
        <span className="flex items-baseline gap-2">
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{row.customer}</span>
          <span className="shrink-0 text-2xs text-muted-foreground">{row.age}</span>
        </span>
        <span className="block truncate font-medium">{row.subject}</span>
        <span className="block truncate text-muted-foreground">{row.preview}</span>
        <span className="mt-1 flex items-center gap-1 overflow-hidden text-2xs whitespace-nowrap">
          <span className="sr-only">{PRIORITY_LABEL[row.priority]} priority.</span>
          {row.isPublic && <span className="rounded-full bg-tint px-1.5 font-semibold text-brand">Public</span>}
          {row.status !== "open" && <span className="rounded-full border border-border px-1.5">{TEAM_STATUS_LABEL[row.status]}</span>}
          {row.tags.map((t) => <span key={t.id} className="rounded-full bg-muted px-1.5">{t.name}</span>)}
          <span className="ml-auto text-muted-foreground">#{row.id} · {row.assignee?.split("@")[0] ?? "Unassigned"}</span>
        </span>
      </Link>
    </li>
  );

  return (
    <>
      <p role="status" className="px-3 text-xs text-muted-foreground empty:hidden">{state.error ? "" : state.message}</p>
      {state.error && <p role="alert" className="px-3 text-sm text-danger">{state.error}</p>}
      {rows.length > 0 && (
        <div className="relative flex flex-wrap items-center gap-1.5 border-b border-border px-3 py-1.5 text-xs">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={chosen.length >= all.length} onChange={(e) => setPicked(e.target.checked ? all : [])} />
            {chosen.length ? `${chosen.length} selected` : "Select all"}
          </label>
          {chosen.length > 0 && (
            <>
              {action("assignee", "Assign", [["", "Nobody"], ...agents.map((a): [string, string] => [a, a])])}
              {action("status", "Status", STATUSES.map((s): [string, string] => [s, TEAM_STATUS_LABEL[s]]))}
              {action("priority", "Priority", PRIORITIES.map((p): [string, string] => [p, PRIORITY_LABEL[p]]))}
              <form onSubmit={(e) => { e.preventDefault(); if (tag.trim()) apply("addTag", tag); }} className="flex gap-1">
                <input value={tag} onChange={(e) => setTag(e.target.value)} list={tagList} autoComplete="off" maxLength={30} aria-label="Tag to add" placeholder="Add tag…" className={`${control} w-24`} />
                <datalist id={tagList}>{tags.map((t) => <option key={t.id} value={t.name} />)}</datalist>
              </form>
              {tags.length > 0 && action("removeTag", "Remove tag", tags.map((t): [string, string] => [String(t.id), t.name]))}
            </>
          )}
        </div>
      )}
      {urgent.length > 0 && (
        <div className="m-2 rounded-panel bg-warning/10 p-1">
          <h2 className="flex items-center gap-1.5 px-2 py-1 text-xs font-semibold">
            <Zap aria-hidden className="size-3.5 text-warning" /> Urgent
          </h2>
          <ul>{urgent.map(item)}</ul>
        </div>
      )}
      <ul className="px-2 pb-2">{rows.filter((row) => row.priority !== "urgent").map(item)}</ul>
    </>
  );
}
