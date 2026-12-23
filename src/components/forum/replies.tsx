"use client";

import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

/** The replies under one answer. Closed until asked for, and opened when one is added while reading. */
export function Replies({ count, label, startOpen, children }: { count: number; label: string; startOpen: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(startOpen);
  const [seen, setSeen] = useState(count);
  if (count !== seen) {
    setSeen(count);
    if (count > seen) setOpen(true);
  }
  if (count === 0) return null;
  return (
    <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)} className="fold group mt-2">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-control px-2 py-1 text-sm font-medium text-brand hover:bg-tint [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown aria-hidden className="size-4 transition-transform duration-200 group-open:rotate-180" />
      </summary>
      {children}
    </details>
  );
}
