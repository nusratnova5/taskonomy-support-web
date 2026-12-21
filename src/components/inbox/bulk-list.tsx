"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { bulkChange } from "@/app/admin/actions";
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
  tags: { id: number; name: string }[];
  current: boolean;
};

type Props = { rows: ListRow[]; agents: string[]; tags: { id: number; name: string }[] };

const control = "rounded-control border border-input bg-surface px-2 py-1 text-xs";
const MARK: Record<Priority, string> = { urgent: "bg-danger", normal: "bg-brand", low: "bg-muted-foreground" };

export function BulkList({ rows, agents, tags }: Props) {
  const [picked, setPicked] = useState<number[]>([]);
  const [tag, setTag] = useState("");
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
    <select aria-label={label} value="-" disabled={busy} onChange={(e) => apply(field, e.target.value)} className={control}>
      <option value="-" disabled>{label}</option>
      {options.map(([value, title]) => <option key={value} value={value}>{title}</option>)}
    </select>
  );

  return (
    <>
      <p role="status" className="px-3 text-xs text-muted-foreground empty:hidden">{state.error ? "" : state.message}</p>
      {state.error && <p role="alert" className="px-3 text-sm text-danger">{state.error}</p>}
      {rows.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-1.5 text-xs">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={chosen.length === rows.length} onChange={(e) => setPicked(e.target.checked ? rows.slice(0, 50).map((row) => row.id) : [])} />
            {chosen.length ? `${chosen.length} selected` : "Select all"}
          </label>
          {chosen.length > 0 && (
            <>
              {action("assignee", "Assign", [["", "Nobody"], ...agents.map((a): [string, string] => [a, a])])}
              {action("status", "Status", STATUSES.map((s): [string, string] => [s, TEAM_STATUS_LABEL[s]]))}
              {action("priority", "Priority", PRIORITIES.map((p): [string, string] => [p, PRIORITY_LABEL[p]]))}
              <form onSubmit={(e) => { e.preventDefault(); if (tag.trim()) apply("addTag", tag); }} className="flex gap-1">
                <input value={tag} onChange={(e) => setTag(e.target.value)} list="bulk-tags" autoComplete="off" maxLength={30} aria-label="Tag to add" placeholder="Add tag…" className={`${control} w-24`} />
                <datalist id="bulk-tags">{tags.map((t) => <option key={t.id} value={t.name} />)}</datalist>
              </form>
              {tags.length > 0 && action("removeTag", "Remove tag", tags.map((t): [string, string] => [String(t.id), t.name]))}
            </>
          )}
        </div>
      )}
      <ul className="divide-y divide-border">
        {rows.map((row) => (
          <li key={row.id} className={`flex gap-2 px-3 py-2.5 ${row.current ? "bg-tint" : "hover:bg-muted"}`}>
            <input
              type="checkbox"
              className="mt-1"
              aria-label={`Select ticket ${row.id}`}
              checked={chosen.includes(row.id)}
              onChange={(e) => setPicked(e.target.checked ? [...chosen, row.id] : chosen.filter((id) => id !== row.id))}
            />
            <Link href={row.href} data-row aria-current={row.current ? "page" : undefined} scroll={false} className="block min-w-0 flex-1 rounded-control">
              <span className="flex items-center gap-2">
                <span aria-hidden className={`size-2 shrink-0 rounded-full ${MARK[row.priority]}`} />
                <span className="sr-only">{PRIORITY_LABEL[row.priority]} priority.</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{row.subject}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{row.age}</span>
              </span>
              <span className="mt-0.5 block truncate text-xs text-muted-foreground">#{row.id} · {row.customer}</span>
              <span className="mt-1 flex flex-wrap items-center gap-1 text-xs">
                <span className="rounded-control border border-border px-1.5">{TEAM_STATUS_LABEL[row.status]}</span>
                {row.priority === "urgent" && <span className="rounded-control border border-danger px-1.5 text-danger">Urgent</span>}
                {row.tags.map((t) => <span key={t.id} className="rounded-control bg-muted px-1.5">{t.name}</span>)}
                <span className="ml-auto truncate text-muted-foreground">{row.assignee?.split("@")[0] ?? "Unassigned"}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
