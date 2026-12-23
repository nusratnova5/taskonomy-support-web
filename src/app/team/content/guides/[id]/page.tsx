import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Panel } from "@/components/ui/panel";
import { AdminLoading } from "@/components/ui/admin-page";
import { field } from "@/components/form-styles";
import { Markdown } from "@/components/markdown";
import { getDb } from "@/db/client";
import { articles } from "@/db/schema";
import { removeGuide, submitGuide } from "../../actions";
import { DeleteForm, EditorForm } from "../../forms";
import { allTopics, editorRequest } from "../../load";
import { EditorPage, Field, TopicAndState } from "../../parts";

export const metadata: Metadata = { title: "Edit guide", robots: { index: false } };

export default function GuideEditor(props: PageProps<"/team/content/guides/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Editor {...props} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: PageProps<"/team/content/guides/[id]">) {
  const { id, saved, error } = await editorRequest("content", params, searchParams);
  const [topics, [guide]] = await Promise.all([
    allTopics(),
    id ? getDb().select().from(articles).where(eq(articles.id, id)) : [],
  ]);
  if (id && !guide) notFound();
  return (
    <EditorPage
      title={id ? "Edit guide" : "New guide"}
      error={error}
      aside={
        guide && (
          <>
            <Panel>
              <h2 id="preview" className="mb-3 text-sm text-muted-foreground">Preview of the saved text</h2>
              <Markdown source={guide.body} />
            </Panel>
            <DeleteForm action={removeGuide} id={guide.id} className="" />
          </>
        )
      }
    >
      <EditorForm key={guide?.updatedAt.toISOString() ?? "new"} saved={saved} action={submitGuide}>
        <input type="hidden" name="id" value={id ?? ""} />
        <input type="hidden" name="version" value={guide?.updatedAt.toISOString() ?? ""} />
        <Field label="Title"><input name="title" required maxLength={200} defaultValue={guide?.title} className={field} /></Field>
        <Field label="Address (left empty, it is made from the title)"><input name="slug" maxLength={100} defaultValue={guide?.slug} className={field} /></Field>
        <TopicAndState topics={topics} value={guide} />
        <Field label="Text (Markdown)"><textarea name="body" required rows={16} defaultValue={guide?.body} className={`${field} font-mono text-sm`} /></Field>
        <p className="text-sm text-muted-foreground">Picture: <code>![what it shows](/guides/file.webp)</code>. Files are in the project&rsquo;s <code>public/guides</code> folder.</p>
      </EditorForm>
    </EditorPage>
  );
}
