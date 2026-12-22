"use client";

import { ArrowLeft, Ticket } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { assignChatToMe, closeChatAction, markChatSeen, sendChatReply, setChatAi } from "@/app/team/chats/actions";
import { Composer } from "@/components/composer";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import type { ChatLine } from "./thread";

export type TeamChat = { status: "ai" | "waiting_team" | "team" | "closed"; assignee: string | null; name: string | null; email: string | null; ticketId: number | null };
type Props = { id: number; initial: ChatLine[]; chat: TeamChat; me: string; back: string; saved: { id: number; title: string; body: string }[] };

const STATUS: Record<TeamChat["status"], string> = { ai: "AI is answering", waiting_team: "Waiting for the team", team: "With the team", closed: "Closed" };

export function TeamPanel({ id, initial, chat: first, me, back, saved }: Props) {
  const [lines, setLines] = useState(initial);
  const [chat, setChat] = useState(first);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const source = new EventSource(`/api/chat/stream?chat=${id}`);
    source.addEventListener("message", (event) => {
      const line: ChatLine = JSON.parse((event as MessageEvent<string>).data);
      setLines((current) => (current.some((existing) => existing.id === line.id) ? current : [...current, line]));
    });
    source.addEventListener("chat", (event) => setChat(JSON.parse((event as MessageEvent<string>).data)));
    return () => source.close();
  }, [id]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
    void markChatSeen(id);
  }, [id, lines.length]);

  const who = chat.name ?? chat.email ?? "Visitor";
  const closed = chat.status === "closed";
  const ai = chat.status === "ai";
  const mine = chat.assignee === me;

  return (
    <section aria-label={`Chat with ${who}`} className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex flex-wrap items-center gap-2 border-b border-border bg-surface px-4 py-3">
        <Link href={back} aria-label="Back to the chats" className="rounded-control p-1 hover:bg-tint lg:hidden">
          <ArrowLeft aria-hidden className="size-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-heading font-semibold">{who}</h1>
          <p className="truncate text-xs text-muted-foreground">
            {chat.email ?? "No email yet"} · {chat.assignee ? (mine ? "Assigned to you" : `Assigned to ${chat.assignee}`) : "Unassigned"}
          </p>
        </div>
        <Badge tone={chat.status === "waiting_team" ? "warning" : chat.status === "ai" ? "brand" : "neutral"}>{STATUS[chat.status]}</Badge>
        {chat.ticketId && (
          <Link href={`/team/inbox/${chat.ticketId}`} className={buttonClass("secondary", false, "sm")}>
            <Ticket aria-hidden className="size-3.5" /> Ticket #{chat.ticketId}
          </Link>
        )}
        {!closed && (
          <div className="flex flex-wrap items-center gap-2">
            <form action={setChatAi}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="on" value={ai ? "0" : "1"} />
              <button type="submit" role="switch" aria-checked={ai} className={buttonClass(ai ? "primary" : "secondary", false, "sm")}>
                Let AI continue: {ai ? "on" : "off"}
              </button>
            </form>
            {!mine && (
              <form action={assignChatToMe}>
                <input type="hidden" name="id" value={id} />
                <button type="submit" className={buttonClass("secondary", false, "sm")}>Assign to me</button>
              </form>
            )}
            <form action={closeChatAction}>
              <input type="hidden" name="id" value={id} />
              <button type="submit" className={buttonClass("quiet", false, "sm")}>Close chat</button>
            </form>
          </div>
        )}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-background px-4 py-3" tabIndex={0} role="region" aria-label="Messages">
        <ol role="log" aria-live="polite" aria-relevant="additions" className="space-y-2">
          {lines.map((line) => (
            <li key={line.id} className={line.authorKind === "customer" ? "flex justify-start" : line.authorKind === "system" ? "flex justify-center" : "flex justify-end"}>
              {line.authorKind === "system" ? (
                <p className="text-xs text-muted-foreground">{line.body}</p>
              ) : (
                <div className={`max-w-[80%] rounded-panel px-3 py-2 ${line.authorKind === "customer" ? "border border-border bg-surface" : line.authorKind === "ai" ? "bg-muted" : "bg-brand text-brand-foreground"}`}>
                  <p className="text-2xs font-semibold opacity-80">{line.authorName}{line.authorKind === "ai" ? " (AI)" : ""}</p>
                  <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{line.body}</p>
                </div>
              )}
            </li>
          ))}
        </ol>
        <div ref={end} />
      </div>
      {closed ? (
        <p className="border-t border-border p-3 text-center text-sm text-muted-foreground">This chat is closed. The customer&apos;s next message starts a new one.</p>
      ) : (
        <div className="border-t border-border p-2">
          <Composer action={sendChatReply} hidden={{ id: String(id) }} label="Reply to the customer" placeholder="Write a reply…" send="Send reply" saved={saved} />
        </div>
      )}
    </section>
  );
}
