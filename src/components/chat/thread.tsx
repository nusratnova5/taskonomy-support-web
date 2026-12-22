"use client";

import { useEffect, useRef, useState } from "react";

export type ChatLine = { id: number; authorKind: "customer" | "ai" | "agent" | "system"; authorName: string; body: string; createdAt: string };
export type ChatState = { status: "ai" | "waiting_team" | "team" | "closed"; hasEmail: boolean };

/** Messages arrive over one stream; ones already shown are ignored when the stream reconnects. */
export function useChatStream(active: boolean, epoch: number) {
  const [lines, setLines] = useState<ChatLine[]>([]);
  const [state, setState] = useState<ChatState | null>(null);
  useEffect(() => {
    if (!active) return;
    const source = new EventSource("/api/chat/stream");
    source.addEventListener("message", (event) => {
      const line: ChatLine = JSON.parse((event as MessageEvent<string>).data);
      setLines((current) => (current.some((existing) => existing.id === line.id) ? current : [...current, line]));
    });
    source.addEventListener("chat", (event) => setState(JSON.parse((event as MessageEvent<string>).data)));
    return () => source.close();
  }, [active, epoch]);
  return { lines, state };
}

/** The scroll area keeps the newest message in view unless the reader has scrolled up. */
export function Thread({ lines }: { lines: ChatLine[] }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [lines.length]);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-background px-3 py-3" tabIndex={0} role="region" aria-label="Messages">
      {lines.length === 0 && (
        <p className="rounded-panel bg-muted p-3 text-sm text-muted-foreground">
          Hi! Ask a question and our assistant will answer. If it cannot help, it will bring in the team.
        </p>
      )}
      <ol role="log" aria-live="polite" aria-relevant="additions" className="space-y-2">
        {lines.map((line) => (
          <li key={line.id} className={line.authorKind === "customer" ? "flex justify-end" : "flex justify-start"}>
            {line.authorKind === "system" ? (
              <p className="mx-auto text-xs text-muted-foreground">{line.body}</p>
            ) : (
              <div className={`max-w-[85%] rounded-panel px-3 py-2 ${line.authorKind === "customer" ? "bg-brand text-brand-foreground" : "border border-border bg-surface"}`}>
                {line.authorKind !== "customer" && <p className="text-2xs font-semibold text-muted-foreground">{line.authorName}</p>}
                <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{line.body}</p>
              </div>
            )}
          </li>
        ))}
      </ol>
      <div ref={end} />
    </div>
  );
}
