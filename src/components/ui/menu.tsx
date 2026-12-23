"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { closeDetails, dismiss } from "./details";

export type Item = { value: string; label: string; href?: string };

type Props = {
  /** Names the menu, and its current value, for screen readers. */
  label: string;
  value?: string;
  items: Item[];
  /** Called for a picked item. One that also has an `href` stays a link, for a new tab or without script. */
  onPick?: (value: string) => void;
  disabled?: boolean;
  trigger: ReactNode;
  className?: string;
  /** Where the panel sits in its positioned parent. */
  panel?: string;
  /** Hover label, for a trigger that is only an icon. */
  tip?: string;
  tipSide?: "start" | "end";
};

/**
 * A list to click, in place of a dropdown that acts on every arrow key.
 * The panel is placed against the nearest positioned parent, so it cannot be cut off.
 */
export function Menu({ label, value, items, onPick, disabled, trigger, className = "", panel = "inset-x-0", tip, tipSide }: Props) {
  const row = (item: Item) => `block w-full truncate rounded-control px-2.5 py-1.5 text-left hover:bg-tint ${item.value === value ? "font-semibold text-brand" : ""}`;

  return (
    <details className="pop" {...dismiss}>
      <summary aria-label={label} data-tip={tip} data-tip-side={tipSide} className={`cursor-pointer list-none [&::-webkit-details-marker]:hidden ${disabled ? "pointer-events-none opacity-60" : ""} ${className}`}>
        {trigger}
      </summary>
      {/* Focusable, so a click inside does not count as leaving in Safari. */}
      <div tabIndex={-1} className={`absolute ${panel} z-20 mt-1 max-h-64 overflow-y-auto rounded-field border border-border bg-surface p-1 text-sm text-foreground shadow-float`}>
        {items.map((item) =>
          item.href ? (
            <Link key={item.value} href={item.href} scroll={false} aria-current={item.value === value ? "true" : undefined} onClick={(e) => closeDetails(e.currentTarget)} onNavigate={onPick && ((e) => { e.preventDefault(); onPick(item.value); })} className={row(item)}>
              {item.label}
            </Link>
          ) : (
            <button key={item.value} type="button" aria-pressed={value === undefined ? undefined : item.value === value} onClick={(e) => { closeDetails(e.currentTarget); onPick?.(item.value); }} className={row(item)}>
              {item.label}
            </button>
          ),
        )}
      </div>
    </details>
  );
}
