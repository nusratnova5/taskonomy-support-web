"use client";

import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { selectFace } from "@/components/form-styles";
import { closeDetails, dismiss } from "./details";

export type Option = { value: string; label: string };

type Props = {
  name: string;
  options: Option[];
  defaultValue?: string;
  /** Shown while nothing is chosen; the person has to pick before sending. */
  required?: boolean;
  placeholder?: string;
};

/**
 * A list that looks the same in every browser, in place of the native one whose popup cannot be styled.
 * A real `<select>` stays underneath, invisible, so the form sends it and "required" still warns.
 * `data-select` lets globals.css style its label like that of any other field.
 */
export function Select({ name, options, defaultValue = "", required, placeholder = "Choose…" }: Props) {
  const [value, setValue] = useState(defaultValue);
  const current = options.find((option) => option.value === value);

  return (
    <div data-select className="relative mt-2">
      <select name={name} required={required} value={value} onChange={(event) => setValue(event.target.value)} tabIndex={-1} aria-hidden className="pointer-events-none absolute inset-0 opacity-0">
        {required && <option value="" disabled>{placeholder}</option>}
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <details className="pop" {...dismiss}>
        <summary className={`${selectFace} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
          <span className={`truncate ${current ? "" : "text-muted-foreground"}`}>{current?.label ?? placeholder}</span>
          <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </summary>
        {/* Focusable, so a click inside does not count as leaving in Safari. */}
        <div tabIndex={-1} className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-field border border-border bg-surface p-1 text-sm text-foreground shadow-float">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={option.value === value}
              onClick={(event) => {
                setValue(option.value);
                closeDetails(event.currentTarget);
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-control px-3 py-2 text-left hover:bg-tint ${option.value === value ? "font-semibold text-brand" : ""}`}
            >
              <span className="truncate">{option.label}</span>
              {option.value === value && <Check aria-hidden className="size-4 shrink-0" />}
            </button>
          ))}
        </div>
      </details>
    </div>
  );
}
