"use client";

import { useState } from "react";
import { LIMITS, MAX_LIMIT, PERIOD, type Limit, type LimitKey } from "@/lib/limits";

/** One limit: a switch, and its number while it is on. A number that is switched off is not sent, so the saved one is kept. */
export function LimitRow({ name, limit }: { name: LimitKey; limit: Limit }) {
  const [on, setOn] = useState(limit.on);
  const { label, hint, per, emails } = LIMITS[name];
  return (
    <div className="border-t border-border py-4 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <label className="flex min-w-0 flex-1 basis-60 cursor-pointer items-start gap-2">
          <input
            type="checkbox"
            role="switch"
            name={`${name}-on`}
            defaultChecked={limit.on}
            onChange={(event) => setOn(event.target.checked)}
            className="relative mt-1 h-6 w-10 shrink-0 cursor-pointer appearance-none rounded-full border border-input bg-muted transition-colors duration-[120ms] before:absolute before:top-0.5 before:left-0.5 before:size-4.5 before:rounded-full before:bg-input before:transition-transform before:duration-[120ms] checked:border-brand checked:bg-brand checked:before:translate-x-4 checked:before:bg-brand-foreground forced-colors:appearance-auto"
          />
          <span className="min-w-0">
            <span className="block font-medium">{label}</span>
            <span className="block text-sm text-muted-foreground">{hint}</span>
          </span>
        </label>
        <div className="flex h-11 w-40 items-center gap-2 text-sm text-muted-foreground max-sm:ml-12">
          <input
            type="number"
            name={name}
            defaultValue={limit.amount}
            required
            min={1}
            max={MAX_LIMIT}
            step={1}
            inputMode="numeric"
            autoComplete="off"
            aria-label={`${label}: how many ${PERIOD[per].label}`}
            disabled={!on}
            hidden={!on}
            className="min-h-11 w-24 rounded-field border border-input bg-surface px-3 py-2 text-base text-foreground tabular-nums hover:border-muted-foreground focus-visible:border-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-tint"
          />
          <span role="status">{on ? PERIOD[per].label : "No limit"}</span>
        </div>
      </div>
      {emails && (
        <div hidden={on} className="unfold">
          <p className="mt-2 ml-12 rounded-field border border-warning bg-warning/10 px-3 py-2 text-sm">Without a limit, one account can post as much as it likes, and every post sends emails.</p>
        </div>
      )}
    </div>
  );
}
