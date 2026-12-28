"use client";

import { Globe, Lock } from "lucide-react";
import { createContext, useContext, useState, type ReactNode } from "react";
import { SplitPage, type Fact } from "@/components/split-page";
import type { Visibility } from "@/lib/tickets/rules";

const FACTS: Fact[] = [
  { name: "Private by default", text: "Only you and our team can read it." },
  { name: "Answers here", text: "Follow every reply under My tickets." },
  { name: "Guides first", text: "Many answers are already in the guides." },
];

const Choice = createContext<[Visibility, (next: Visibility) => void]>(["private", () => {}]);

/** The page, titled by who will read the question. The choice is made below, in the form, so both share it. */
export function NewTicketLayout({ start, children }: { start: Visibility; children: ReactNode }) {
  const choice = useState(start);
  return (
    <Choice.Provider value={choice}>
      <SplitPage title={choice[0] === "public" ? "Ask the community" : "New ticket"} lead="Tell us what you were trying to do and what happened instead." facts={FACTS}>
        {children}
      </SplitPage>
    </Choice.Provider>
  );
}

/** Who will read what is written below. Said first, so nobody posts something private to everyone. */
export function Audience({ postedAs }: { postedAs: string }) {
  const [visibility, setVisibility] = useContext(Choice);
  const everyone = visibility === "public";
  const toggle = (
    <button type="button" onClick={() => setVisibility(everyone ? "private" : "public")} className="rounded-control text-left text-sm font-medium text-brand underline-offset-4 hover:underline">
      {everyone ? "Send it privately to our team instead" : "Ask the community instead"}
    </button>
  );
  if (!everyone) {
    return (
      <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <input type="hidden" name="visibility" value={visibility} />
        <Lock aria-hidden className="size-4 shrink-0" />
        <span>Only you and our team can see this</span>
        {toggle}
      </div>
    );
  }
  return (
    <div>
      <input type="hidden" name="visibility" value={visibility} />
      <div className="rounded-panel border border-warning bg-warning/10 p-4">
        <div role="status" className="flex items-start gap-3">
          <Globe aria-hidden className="mt-1 size-4 shrink-0 text-warning" />
          <div className="min-w-0">
            <p className="font-medium">Everyone can see this</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Anyone on the internet can read it, with the name &ldquo;{postedAs}&rdquo; beside it, and search engines can find it. Leave out passwords, payment details and anything private.
            </p>
          </div>
        </div>
        <div className="mt-2">{toggle}</div>
      </div>
    </div>
  );
}
