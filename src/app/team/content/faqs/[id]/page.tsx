import { AdminLoading } from "@/components/ui/admin-page";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { field } from "@/components/form-styles";
import { getDb } from "@/db/client";
import { faqs } from "@/db/schema";
import { removeFaq, submitFaq } from "../../actions";
import { DeleteForm, EditorForm } from "../../forms";
import { allTopics, editorRequest } from "../../load";
import { EditorPage, Field, TopicAndState } from "../../parts";

export const metadata: Metadata = { title: "Edit FAQ", robots: { index: false } };

export default function FaqEditor(props: PageProps<"/team/content/faqs/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Editor {...props} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: PageProps<"/team/content/faqs/[id]">) {
  const { id, saved, error } = await editorRequest(params, searchParams);
  const [topics, [faq]] = await Promise.all([
    allTopics(),
    id ? getDb().select().from(faqs).where(eq(faqs.id, id)) : Promise.resolve([]),
  ]);
  if (id && !faq) notFound();
  return (
    <EditorPage title={id ? "Edit FAQ" : "New FAQ"} error={error}>
      <EditorForm key={faq?.updatedAt.toISOString() ?? "new"} saved={saved} action={submitFaq}>
        <input type="hidden" name="id" value={id ?? ""} />
        <input type="hidden" name="version" value={faq?.updatedAt.toISOString() ?? ""} />
        <Field label="Question"><input name="question" required maxLength={300} defaultValue={faq?.question} className={field} /></Field>
        <TopicAndState topics={topics} value={faq} />
        <Field label="Answer (Markdown)"><textarea name="answer" required rows={6} maxLength={5000} defaultValue={faq?.answer} className={field} /></Field>
      </EditorForm>
      {faq && <DeleteForm action={removeFaq} id={faq.id} />}
    </EditorPage>
  );
}
