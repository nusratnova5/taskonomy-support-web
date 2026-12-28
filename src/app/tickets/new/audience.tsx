"use client";

import { Globe, Lock } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import type { Visibility } from "@/lib/tickets/rules";

/** The page title, and who will read what is written below. Said first, so nobody posts something private to everyone. */
export function Audience({ start, postedAs }: { start: Visibility; postedAs: string }) {
  const [visibility, setVisibility] = useState(start);
  const everyone = visibility === "public";
  const Icon = everyone ? Globe : Lock;
  return (
    <div>
      <PageHeader title={everyone ? "Ask the community" : "New ticket"} />
      <input type="hidden" name="visibility" value={visibility} />
      <div className={`rounded-panel border p-4 ${everyone ? "border-warning bg-warning/10" : "border-border bg-surface"}`}>
        <div role="status" className="flex items-start gap-3">
          <Icon aria-hidden className={`mt-1 size-4 shrink-0 ${everyone ? "text-warning" : "text-muted-foreground"}`} />
          <div className="min-w-0">
            <p className="font-medium">{everyone ? "Everyone can see this" : "Only you and our team can see this"}</p>
            {everyone && (
              <p className="mt-1 text-sm text-muted-foreground">
                Anyone on the internet can read it, with the name &ldquo;{postedAs}&rdquo; beside it, and search engines can find it. Leave out passwords, payment details and anything private.
              </p>
            )}
          </div>
        </div>
        <button type="button" onClick={() => setVisibility(everyone ? "private" : "public")} className="mt-2 rounded-control text-left text-sm font-medium text-brand underline-offset-4 hover:underline">
          {everyone ? "Send it privately to our team instead" : "Ask the community instead"}
        </button>
      </div>
    </div>
  );
}
