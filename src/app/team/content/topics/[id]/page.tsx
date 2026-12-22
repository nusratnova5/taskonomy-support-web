import { AdminLoading } from "@/components/ui/admin-page";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { field } from "@/components/form-styles";
import { getDb } from "@/db/client";
import { topics } from "@/db/schema";
import { requireAgent } from "@/lib/auth/session";
import { removeTopic, submitTopic } from "../../actions";
import { DeleteForm, EditorForm } from "../../forms";
import { editorRequest } from "../../load";
import { EditorPage, Field } from "../../parts";

export const metadata: Metadata = { title: "Edit topic", robots: { index: false } };

export default function TopicEditor(props: PageProps<"/team/content/topics/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Editor {...props} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: PageProps<"/team/content/topics/[id]">) {
  const { id, saved, error } = await editorRequest(params, searchParams);
  if ((await requireAgent()).role !== "admin") notFound();
  const [topic] = id ? await getDb().select().from(topics).where(eq(topics.id, id)) : [];
  if (id && !topic) notFound();
  return (
    <EditorPage title={id ? "Edit topic" : "New topic"} error={error}>
      <EditorForm key={id ?? "new"} saved={saved} action={submitTopic}>
        <input type="hidden" name="id" value={id ?? ""} />
        <Field label="Title"><input name="title" required maxLength={100} defaultValue={topic?.title} className={field} /></Field>
        <Field label="Address (left empty, it is made from the title)"><input name="slug" maxLength={100} defaultValue={topic?.slug} className={field} /></Field>
        <Field label="Order"><input type="number" name="position" min={0} max={10000} defaultValue={topic?.position ?? 0} className={field} /></Field>
      </EditorForm>
      {topic && <DeleteForm action={removeTopic} id={topic.id} />}
    </EditorPage>
  );
}
