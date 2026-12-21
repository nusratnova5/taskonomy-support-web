import { pageTitle } from "@/components/ui/styles";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { field } from "@/components/form-styles";
import { getDb } from "@/db/client";
import { changelogEntries } from "@/db/schema";
import { today } from "@/lib/status/states";
import { DeleteForm } from "../../content/forms";
import { editorRequest } from "../../content/load";
import { removeEntry, submitEntry } from "../../updates-actions";

export const metadata: Metadata = { title: "Edit update", robots: { index: false } };

export default function EntryEditor(props: PageProps<"/admin/changelog/[id]">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Editor {...props} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: PageProps<"/admin/changelog/[id]">) {
  // Checks the team member before anything is read.
  const { id, saved } = await editorRequest(params, searchParams);
  const [entry] = id ? await getDb().select().from(changelogEntries).where(eq(changelogEntries.id, id)) : [];
  if (id && !entry) notFound();
  const version = entry?.updatedAt.toISOString() ?? "";
  return (
    <section className="mx-auto max-w-2xl">
      <Link href="/admin/changelog" className="text-sm underline">All updates</Link>
      <h1 className={`mt-2 mb-4 ${pageTitle}`}>{id ? "Edit update" : "New update"}</h1>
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
            <select name="status" defaultValue={entry?.status ?? "draft"} className={field}>
              <option value="draft">Draft (hidden)</option>
              <option value="published">Published</option>
            </select>
          </label>
        </div>
        <label className="block">
          Text (Markdown)
          <textarea name="body" required rows={14} maxLength={20000} defaultValue={entry?.body} className={`${field} font-mono text-sm`} />
        </label>
      </ActionForm>
      {entry && <DeleteForm action={removeEntry} id={entry.id} />}
    </section>
  );
}
