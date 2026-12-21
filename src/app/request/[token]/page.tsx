import { pageTitle } from "@/components/ui/styles";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Composer } from "@/components/composer";
import { Conversation, ThreadScroll } from "@/components/conversation";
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
        <h1 className={pageTitle}>This link has expired</h1>
        <p className="mt-2">Please <Link href="/contact" className="underline">send us a new message</Link>.</p>
      </section>
    );
  }
  return (
    <section className="mx-auto max-w-2xl">
      <div className="flex h-[calc(100dvh-11rem)] min-h-96 flex-col overflow-hidden rounded-panel border border-border bg-surface">
        <div className="shrink-0 border-b border-border px-4 py-2">
          <h1 className="text-sm font-bold">Your request #{ticket.id}</h1>
          <p className="text-xs text-muted-foreground">{STATUS_LABEL[ticket.status]}</p>
        </div>
        <ThreadScroll>
          <Conversation messages={ticket.messages} token={token} />
        </ThreadScroll>
        {ticket.status !== "closed" && (
          <div className="shrink-0 border-t border-border p-2">
            <Composer action={replyToRequest} hidden={{ token }} label="Your reply" placeholder="Write a reply…" send="Send reply" />
          </div>
        )}
      </div>
    </section>
  );
}
