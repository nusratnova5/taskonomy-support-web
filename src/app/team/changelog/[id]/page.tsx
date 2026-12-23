import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminLoading, AdminPage } from "@/components/ui/admin-page";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { ActionForm } from "@/components/action-form";
import { field } from "@/components/form-styles";
import { getDb } from "@/db/client";
import { changelogEntries } from "@/db/schema";
import { today } from "@/lib/status/states";
import { DeleteForm } from "../../content/forms";
import { editorRequest } from "../../content/load";
import { STATES } from "../../content/parts";
import { removeEntry, submitEntry } from "../../updates-actions";

export const metadata: Metadata = { title: "Edit update", robots: { index: false } };

export default function EntryEditor(props: PageProps<"/team/changelog/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Editor {...props} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: PageProps<"/team/changelog/[id]">) {
  // Checks the team member before anything is read.
  const { id, saved } = await editorRequest("changelog", params, searchParams);
  const [entry] = id ? await getDb().select().from(changelogEntries).where(eq(changelogEntries.id, id)) : [];
  if (id && !entry) notFound();
  const version = entry?.updatedAt.toISOString() ?? "";
  return (
    <AdminPage title={id ? "Edit update" : "New update"} crumbs={[{ href: "/team/changelog", label: "What's new" }]}>
      <Panel className="sm:p-6">
        <ActionForm action={submitEntry} submit="Save" fieldsKey={version} saved={saved}>
          <input type="hidden" name="id" value={id ?? ""} />
          <input type="hidden" name="version" value={version} />
          <label className="block">
            Title
            <input name="title" required maxLength={200} defaultValue={entry?.title} className={field} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              Date
              <input type="date" name="releasedOn" required defaultValue={entry?.releasedOn ?? today()} className={field} />
            </label>
            <label className="block">
              State
              <Select name="status" defaultValue={entry?.status ?? "draft"} options={STATES} />
            </label>
          </div>
          <label className="block">
            Text (Markdown)
            <textarea name="body" required rows={14} maxLength={20000} defaultValue={entry?.body} className={`${field} font-mono text-sm`} />
          </label>
        </ActionForm>
      </Panel>
      {entry && <DeleteForm action={removeEntry} id={entry.id} />}
    </AdminPage>
  );
}
