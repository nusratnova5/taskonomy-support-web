import { ChevronDown, Search, X } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { Menu, type Item } from "@/components/ui/menu";

export type Choice = { name: string; label: string; value: string; items: Item[]; active: boolean };

type Props = {
  action: string;
  q: string;
  /** Kept while searching. */
  keep: Record<string, string>;
  choices: Choice[];
  clear: string | null;
};

export function Filters({ action, q, keep, choices, clear }: Props) {
  return (
    <div className="space-y-1.5 border-b border-border p-2">
      {/* Keyed by the address, so the box always shows what the list shows. */}
      <Form key={q} action={action} scroll={false} className="relative">
        {Object.entries(keep).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
        <Search aria-hidden className="pointer-events-none absolute top-2 left-3 size-4 text-muted-foreground" />
        <input type="search" name="q" defaultValue={q} data-search aria-label="Search tickets" placeholder="Search tickets…" autoComplete="off" maxLength={200} className="w-full min-w-0 rounded-full bg-muted py-1.5 pr-3 pl-9 text-sm" />
      </Form>
      <div className="relative flex flex-wrap gap-1">
        {choices.map((choice) => (
          <Menu
            key={choice.name}
            label={`${choice.label}: ${choice.items.find((i) => i.value === choice.value)?.label}`}
            value={choice.value}
            items={choice.items}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${choice.active ? "bg-tint text-brand" : "bg-muted text-muted-foreground"}`}
            trigger={
              <>
                <span className="max-w-24 truncate">{choice.active ? choice.items.find((i) => i.value === choice.value)?.label : choice.label}</span>
                <ChevronDown aria-hidden className="size-3" />
              </>
            }
          />
        ))}
        {clear && (
          <Link href={clear} scroll={false} className="flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-muted-foreground underline">
            <X aria-hidden className="size-3" /> Clear
          </Link>
        )}
      </div>
    </div>
  );
}
