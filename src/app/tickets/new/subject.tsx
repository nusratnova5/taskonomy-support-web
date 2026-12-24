"use client";

import { useRef, useState } from "react";
import { field } from "@/components/form-styles";
import { suggest } from "../actions";

export function Subject() {
  const [guides, setGuides] = useState<{ title: string; href: string }[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef("");

  function changed(value: string) {
    latest.current = value;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const found = await suggest(value);
        if (latest.current === value) setGuides(found);
      } catch {
        // Suggestions are a help, not a step: ignore failures.
      }
    }, 400);
  }

  return (
    <div>
      <label className="block">
        What do you need help with?
        <input name="subject" required maxLength={150} placeholder="For example: I cannot invite a teammate" onChange={(e) => changed(e.target.value)} className={field} />
      </label>
      <div role="status">
        {guides.length > 0 && (
          <div className="mt-2 rounded-panel border border-border p-3 text-sm">
            <p className="font-medium">These guides may answer it now:</p>
            <ul className="mt-1 space-y-1">
              {guides.map((guide) => (
                <li key={guide.href}>
                  {/* A new tab keeps what has been typed here. */}
                  <a href={guide.href} target="_blank" rel="noreferrer" className="underline">{guide.title}</a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
