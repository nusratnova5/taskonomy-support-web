"use client";

import { Search, X } from "lucide-react";
import Form from "next/form";
import Link from "next/link";

export type Choice = { name: string; label: string; value: string; options: [string, string][] };

const control = "min-w-0 rounded-control border border-input bg-surface px-2 py-1.5 text-sm";

type Props = { action: string; view: string; q: string; selects: Choice[]; chips: { label: string; href: string }[] };

export function Filters({ action, view, q, selects, chips }: Props) {
  return (
    <div className="space-y-2 border-b border-border p-2">
      {/* Keyed by the address, so the fields always show what the list shows. */}
      <Form key={JSON.stringify([view, q, selects.map((s) => s.value)])} action={action} className="space-y-2" scroll={false}>
        <input type="hidden" name="view" value={view} />
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <input type="search" name="q" defaultValue={q} data-search aria-label="Search tickets" placeholder="Search tickets…" autoComplete="off" maxLength={200} className={`${control} w-full py-2 pl-8`} />
        </div>
        <details>
          <summary className="cursor-pointer rounded-control px-1 text-sm font-medium">Filter and sort</summary>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {selects.map((select) => (
              <label key={select.name} className="block min-w-0 text-xs text-muted-foreground">
                {select.label}
                <select name={select.name} defaultValue={select.value} onChange={(e) => e.currentTarget.form?.requestSubmit()} className={`${control} mt-0.5 block w-full text-foreground`}>
                  {select.options.map(([value, title]) => <option key={value} value={value}>{title}</option>)}
                </select>
              </label>
            ))}
          </div>
        </details>
      </Form>
      {chips.length > 0 && (
        <ul aria-label="Active filters" className="flex flex-wrap gap-1">
          {chips.map((chip) => (
            <li key={chip.label}>
              <Link href={chip.href} scroll={false} className="flex items-center gap-1 rounded-control bg-tint px-2 py-0.5 text-xs font-medium text-brand">
                {chip.label}
                <X aria-hidden className="size-3" />
                <span className="sr-only">(remove)</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
