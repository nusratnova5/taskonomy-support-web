import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Conversation } from "@/components/conversation";
import { FilePicker } from "@/components/file-picker";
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
      <Link href="/tickets" className="text-sm underline">My tickets</Link>
      <h1 className="mt-2 text-[1.875rem] leading-tight font-bold tracking-tight break-words">#{ticket.id} {ticket.subject}</h1>
      <p className="mt-1 mb-6 text-muted-foreground">{STATUS_LABEL[ticket.status]}</p>
      <Conversation messages={ticket.messages} />

      {ticket.status === "closed" ? (
        <p className="mt-6">This ticket is closed. <Link href="/tickets/new" className="underline">Open a new one</Link> if you need more help.</p>
      ) : (
        <div className="mt-6 space-y-4">
          <ActionForm key={ticket.id} action={submitReply} submit="Send reply" done="Sent.">
            <input type="hidden" name="id" value={ticket.id} />
            <label className="block">
              Your reply
              <textarea name="body" required rows={5} maxLength={10000} className={field} />
            </label>
            <FilePicker />
          </ActionForm>
          <form action={closeTicket}>
            <input type="hidden" name="id" value={ticket.id} />
            <button type="submit" className="underline">Close this ticket</button>
          </form>
        </div>
      )}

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
