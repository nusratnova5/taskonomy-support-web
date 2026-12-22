import Link from "next/link";
import { notFound } from "next/navigation";
import { getChat, listChats, type ChatView } from "@/db/agent-chats";
import { listSavedReplies } from "@/db/agent-tickets";
import { getDb } from "@/db/client";
import { Badge } from "@/components/ui/badge";
import { requireAgent } from "@/lib/auth/session";
import { age } from "@/lib/tickets/display";
import { AlertsButton } from "./alerts";
import { TeamPanel } from "./team-panel";

const VIEWS: [ChatView, string][] = [["waiting", "Waiting"], ["mine", "Mine"], ["all", "All"]];
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>>; chatId?: number };

/** The list of chats beside the open one; one at a time on small screens. */
export async function ChatsView({ searchParams, chatId }: Props) {
  const agent = await requireAgent();
  const asked = (await searchParams).view;
  const view = VIEWS.find(([name]) => name === asked)?.[0] ?? "waiting";
  const db = getDb();
  const [rows, open, saved] = await Promise.all([listChats(db, agent, view), chatId ? getChat(db, chatId, agent) : null, listSavedReplies(db)]);
  if (chatId && !open) notFound();
  const now = new Date();
  const href = (id?: number, to = view) => `/team/chats${id ? `/${id}` : ""}?view=${to}`;

  return (
    <div className="flex flex-col lg:grid lg:h-[calc(100dvh-3rem)] lg:grid-cols-[22rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
      <section aria-label="Chats" className={`min-w-0 border-border bg-surface lg:overflow-y-auto lg:border-r ${chatId ? "max-lg:hidden" : ""}`}>
        <div className="flex flex-wrap items-center gap-2 px-3 pt-3">
          <h1 className="text-xl font-bold tracking-tight">Chats</h1>
          <AlertsButton />
        </div>
        <nav aria-label="Chat views" className="flex gap-1 px-3 py-2 text-xs">
          {VIEWS.map(([name, label]) => (
            <Link key={name} href={href(chatId, name)} aria-current={name === view ? "page" : undefined} className={`rounded-full px-3 py-1 font-semibold ${name === view ? "bg-tint text-brand" : "text-muted-foreground hover:bg-muted"}`}>
              {label}
            </Link>
          ))}
        </nav>
        <ul>
          {rows.map((row) => (
            <li key={row.id} className="border-t border-border">
              <Link href={href(row.id)} aria-current={row.id === chatId ? "page" : undefined} className={`block px-3 py-2.5 hover:bg-tint ${row.id === chatId ? "bg-tint" : ""}`}>
                <span className="flex items-center gap-2">
                  {row.unread && <span aria-label="Unread" className="size-2 shrink-0 rounded-full bg-brand" />}
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{row.name ?? row.email ?? "Visitor"}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{age(row.lastMessageAt, now)}</span>
                </span>
                <span className="mt-0.5 block truncate text-xs text-muted-foreground">{row.preview}</span>
                {row.status !== "team" && (
                  <span className="mt-1 block">
                    <Badge tone={row.status === "waiting_team" ? "warning" : "neutral"}>{row.status === "waiting_team" ? "Waiting" : row.status === "ai" ? "AI" : "Closed"}</Badge>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
        {rows.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No chats here.</p>}
      </section>
      {open ? (
        <TeamPanel
          key={open.id}
          id={open.id}
          initial={open.messages.map((m) => ({ id: m.id, authorKind: m.authorKind, authorName: m.authorName, body: m.body, createdAt: m.createdAt.toISOString() }))}
          chat={{ status: open.status, assignee: open.assignee, name: open.name, email: open.email, ticketId: open.ticketId }}
          me={agent.email}
          back={href(undefined)}
          saved={saved}
        />
      ) : (
        <div className="hidden place-items-center p-6 text-center text-muted-foreground lg:grid">
          <p>Choose a chat to read it here.</p>
        </div>
      )}
    </div>
  );
}
