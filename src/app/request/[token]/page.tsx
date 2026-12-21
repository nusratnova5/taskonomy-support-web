import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Conversation } from "@/components/conversation";
import { field } from "@/components/form-styles";
import { getDb } from "@/db/client";
import { closeStale, getGuestTicket } from "@/db/tickets";
import { STATUS_LABEL } from "@/lib/tickets/rules";
import { replyToRequest } from "../../contact/actions";

// The address is the key to this page, so it must not be passed on or indexed.
export const metadata: Metadata = { title: "Your request", robots: { index: false }, referrer: "no-referrer" };

export default function RequestPage({ params }: PageProps<"/request/[token]">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Request params={params} />
    </Suspense>
  );
}

async function Request({ params }: Pick<PageProps<"/request/[token]">, "params">) {
  const { token } = await params;
  const { connection } = await import("next/server");
  await connection();
  await closeStale(getDb());
  const ticket = await getGuestTicket(getDb(), token);
  if (!ticket) {
    return (
      <section className="mx-auto max-w-md">
        <h1 className="text-[1.875rem] leading-tight font-bold tracking-tight">This link has expired</h1>
        <p className="mt-2">Please <Link href="/contact" className="underline">send us a new message</Link>.</p>
      </section>
    );
  }
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-[1.875rem] leading-tight font-bold tracking-tight">Your request #{ticket.id}</h1>
      <p className="mt-1 mb-6 text-muted-foreground">{STATUS_LABEL[ticket.status]}</p>
      <Conversation messages={ticket.messages} token={token} />
      {ticket.status !== "closed" && (
        <div className="mt-6">
          <ActionForm action={replyToRequest} submit="Send reply" done="Sent.">
            <input type="hidden" name="token" value={token} />
            <label className="block">
              Your reply
              <textarea name="body" required rows={5} maxLength={10000} className={field} />
            </label>
          </ActionForm>
        </div>
      )}
    </section>
  );
}
