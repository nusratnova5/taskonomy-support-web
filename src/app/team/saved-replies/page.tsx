import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading, AdminPage, CardHeader } from "@/components/ui/admin-page";
import { Panel } from "@/components/ui/panel";
import { ActionForm } from "@/components/action-form";
import { field } from "@/components/form-styles";
import { listSavedReplies } from "@/db/agent-tickets";
import { getDb } from "@/db/client";
import { requirePage } from "@/lib/auth/session";
import { addSavedReply, removeSavedReply } from "../actions";
import { DeleteForm } from "../content/forms";

export const metadata: Metadata = { title: "Saved replies", robots: { index: false } };

export default function RepliesPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Replies />
    </Suspense>
  );
}

async function Replies() {
  await requirePage("replies");
  const list = await listSavedReplies(getDb());
  return (
    <AdminPage title="Saved replies" description="Answers the team can drop into a ticket with one click.">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <Panel>
          <CardHeader title="Your replies" count={list.length} />
          {list.length === 0 && <p className="text-sm text-muted-foreground">No saved replies yet. Add the first one.</p>}
          <ul className="divide-y divide-border">
            {list.map((reply) => (
              <li key={reply.id} className="flex items-start justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium">{reply.title}</p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{reply.body}</p>
                </div>
                <DeleteForm
                  action={removeSavedReply}
                  id={reply.id}
                  label={<>Delete <span className="sr-only">{reply.title}</span></>}
                  className=""
                  linkClass="text-sm text-danger hover:underline"
                />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <CardHeader title="Add a reply" />
          <ActionForm action={addSavedReply} submit="Save" done="Saved.">
            <label className="block">
              Title
              <input name="title" required maxLength={100} className={field} />
              <span className="mt-2 block text-sm text-muted-foreground">To change a saved reply, use its title again. The new text replaces the old.</span>
            </label>
            <label className="block">
              Text
              <textarea name="body" required rows={5} maxLength={5000} className={field} />
            </label>
          </ActionForm>
        </Panel>
      </div>
    </AdminPage>
  );
}
