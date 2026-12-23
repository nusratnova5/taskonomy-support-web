import { ChevronDown, Search, X } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";
import { chip, quietField } from "@/components/ui/styles";
import { Menu, type Item } from "@/components/ui/menu";

export type Choice = { name: string; label: string; value: string; items: Item[]; active: boolean };

type Props = {
  action: string;
  q: string;
  /** Kept while searching. */
  keep: Record<string, string>;
  /** Always shown. */
  main: Choice[];
  /** Behind "More filters". */
  more: Choice[];
  /** How many of `more` are in use. */
  used: number;
  clear: string | null;
};

/** One row of filters. Positioned, so an open list lines up with the row. */
function Row({ choices, children }: { choices: Choice[]; children?: ReactNode }) {
  return (
    <div className="relative flex flex-wrap gap-2">
      {choices.map((choice) => {
        const current = choice.items.find((item) => item.value === choice.value)?.label;
        return (
          <Menu
            key={choice.name}
            label={`${choice.label}: ${current ?? "not found"}`}
            value={choice.value}
            items={choice.items}
            className={chip(choice.active)}
            trigger={
              <>
                <span className="max-w-24 truncate">{(choice.active && current) || choice.label}</span>
                <ChevronDown aria-hidden className="size-3" />
              </>
            }
          />
        );
      })}
      {children}
    </div>
  );
}

export function Filters({ action, q, keep, main, more, used, clear }: Props) {
  return (
    <div className="space-y-2 border-b border-border p-2">
      {/* Keyed by the address, so the box always shows what the list shows. */}
      <Form key={q} action={action} scroll={false} className="relative">
        {Object.entries(keep).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input type="search" name="q" defaultValue={q} data-search aria-label="Search tickets" placeholder="Search tickets…" autoComplete="off" maxLength={200} className={`${quietField} pl-8`} />
      </Form>
      <Row choices={main}>
        {clear && (
          <Link href={clear} scroll={false} className="flex min-h-8 items-center gap-1 rounded-full px-2 text-xs font-medium text-muted-foreground underline">
            <X aria-hidden className="size-3" /> Clear
          </Link>
        )}
      </Row>
      {/* Open from the start when one of them is in use, so nothing filters the list unseen. */}
      <details open={used > 0} className="fold group/more">
        <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1 rounded-control px-2 text-xs font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
          {used > 0 ? `More filters · ${used}` : "More filters"}
          <ChevronDown aria-hidden className="size-3 transition-transform duration-[120ms] group-open/more:rotate-180" />
        </summary>
        <div className="pt-2">
          <Row choices={more} />
        </div>
      </details>
    </div>
  );
}
