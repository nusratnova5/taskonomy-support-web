import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Composer } from "@/components/composer";
import { Conversation, ThreadScroll } from "@/components/conversation";
import { Avatar } from "@/components/ui/avatar";
import { field } from "@/components/form-styles";
import { getDb } from "@/db/client";
import { closeStale, getMyTicket } from "@/db/tickets";
import { requireUser } from "@/lib/auth/session";
import { rowId } from "@/lib/form";
import { STATUS_LABEL } from "@/lib/tickets/rules";
import { closeTicket, rateTicket, submitReply } from "../actions";

export const metadata: Metadata = { title: "Ticket", robots: { index: false } };

export default function TicketPage({ params }: PageProps<"/tickets/[id]">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Ticket params={params} />
    </Suspense>
  );
}

async function Ticket({ params }: Pick<PageProps<"/tickets/[id]">, "params">) {
  const { id } = await params;
  const user = await requireUser(`/tickets/${encodeURIComponent(id)}`);
  const parsed = rowId.safeParse(id);
  if (!parsed.success) notFound();
  await closeStale(getDb());
  const ticket = await getMyTicket(getDb(), user.id, parsed.data);
  if (!ticket) notFound();
  const finished = ticket.status === "solved" || ticket.status === "closed";
  return (
    <section className="mx-auto max-w-2xl">
      <div className="flex h-[calc(100dvh-11rem)] min-h-96 flex-col overflow-hidden rounded-panel border border-border bg-surface">
        <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2">
          <Link href="/tickets" aria-label="Back to my tickets" data-tip="Back to my tickets" data-tip-side="start" className="flex size-8 shrink-0 items-center justify-center rounded-full text-brand hover:bg-tint">
            <ArrowLeft aria-hidden className="size-5" />
          </Link>
          <Avatar name="Taskonomy Support" className="size-9 text-xs" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-bold" title={ticket.subject}>#{ticket.id} {ticket.subject}</h1>
            <p className="truncate text-xs text-muted-foreground">{STATUS_LABEL[ticket.status]}</p>
          </div>
          {ticket.status !== "closed" && (
            <form action={closeTicket}>
              <input type="hidden" name="id" value={ticket.id} />
              <button type="submit" className="rounded-full px-3 py-1 text-xs font-semibold text-muted-foreground hover:bg-muted">Close ticket</button>
            </form>
          )}
        </div>
        <ThreadScroll>
          <Conversation messages={ticket.messages} />
        </ThreadScroll>
        <div className="shrink-0 border-t border-border p-2">
          {ticket.status === "closed" ? (
            <p className="text-center text-sm">This ticket is closed. <Link href="/tickets/new" className="underline">Open a new one</Link> if you need more help.</p>
          ) : (
            <Composer key={ticket.id} action={submitReply} hidden={{ id: String(ticket.id) }} label="Your reply" placeholder="Write a reply…" send="Send reply" files />
          )}
        </div>
      </div>

      {finished && (
        <div className="mt-8 border-t border-border pt-6">
          {ticket.rating ? (
            <p>You rated this {ticket.rating} out of 5. Thank you.</p>
          ) : (
            <ActionForm action={rateTicket} submit="Send rating">
              <input type="hidden" name="id" value={ticket.id} />
              <fieldset>
                <legend>How was our help? 1 is poor, 5 is great.</legend>
                <div className="mt-2 flex gap-4">
                  {[1, 2, 3, 4, 5].map((score) => (
                    <label key={score} className="flex items-center gap-1">
                      <input type="radio" name="rating" value={score} required /> {score}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="block">
                Comment (optional)
                <textarea name="comment" rows={2} maxLength={1000} className={field} />
              </label>
            </ActionForm>
          )}
        </div>
      )}
    </section>
  );
}
