import { pageTitle } from "@/components/ui/styles";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { field } from "@/components/form-styles";
import { listSavedReplies } from "@/db/agent-tickets";
import { getDb } from "@/db/client";
import { requireAgent } from "@/lib/auth/session";
import { addSavedReply, removeSavedReply } from "../actions";

export const metadata: Metadata = { title: "Saved replies", robots: { index: false } };

export default function RepliesPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Replies />
    </Suspense>
  );
}

async function Replies() {
  await requireAgent();
  const list = await listSavedReplies(getDb());
  return (
    <section className="mx-auto max-w-2xl">
      <Link href="/admin" className="text-sm underline">All tickets</Link>
      <h1 className={`mt-2 mb-4 ${pageTitle}`}>Saved replies</h1>
      <ul className="mb-8 divide-y divide-border">
        {list.map((reply) => (
          <li key={reply.id} className="py-3">
            <p className="font-medium">{reply.title}</p>
            <p className="whitespace-pre-wrap text-muted-foreground">{reply.body}</p>
            <form action={removeSavedReply}>
              <input type="hidden" name="id" value={reply.id} />
              <button type="submit" className="text-sm text-danger underline">
                Delete <span className="sr-only">{reply.title}</span>
              </button>
            </form>
          </li>
        ))}
      </ul>
      <ActionForm action={addSavedReply} submit="Save" done="Saved.">
        <label className="block">
          Title (an existing title replaces that reply)
          <input name="title" required maxLength={100} className={field} />
        </label>
        <label className="block">
          Text
          <textarea name="body" required rows={5} maxLength={5000} className={field} />
        </label>
      </ActionForm>
    </section>
  );
}
