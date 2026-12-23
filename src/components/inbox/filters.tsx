import { ChevronDown, Search, X } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { chip, quietField } from "@/components/ui/styles";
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
    <div className="space-y-2 border-b border-border p-2">
      {/* Keyed by the address, so the box always shows what the list shows. */}
      <Form key={q} action={action} scroll={false} className="relative">
        {Object.entries(keep).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input type="search" name="q" defaultValue={q} data-search aria-label="Search tickets" placeholder="Search tickets…" autoComplete="off" maxLength={200} className={`${quietField} pl-8`} />
      </Form>
      <div className="relative flex flex-wrap gap-1">
        {choices.map((choice) => (
          <Menu
            key={choice.name}
            label={`${choice.label}: ${choice.items.find((i) => i.value === choice.value)?.label}`}
            value={choice.value}
            items={choice.items}
            className={chip(choice.active)}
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
