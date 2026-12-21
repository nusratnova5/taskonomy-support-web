import Link from "next/link";
import type { ReactNode } from "react";
import { field } from "@/components/form-styles";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      {label}
      {children}
    </label>
  );
}

export function TopicAndState({ topics, value }: { topics: { id: number; title: string }[]; value?: { topicId: number; status: string; position: number } }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="Topic">
        <select name="topicId" required defaultValue={value?.topicId ?? ""} className={field}>
          <option value="" disabled>Choose…</option>
          {topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.title}</option>)}
        </select>
      </Field>
      <Field label="State">
        <select name="status" defaultValue={value?.status ?? "draft"} className={field}>
          <option value="draft">Draft (hidden)</option>
          <option value="published">Published</option>
        </select>
      </Field>
      <Field label="Order">
        <input type="number" name="position" min={0} max={10000} defaultValue={value?.position ?? 0} className={field} />
      </Field>
    </div>
  );
}

export function EditorPage({ title, saved, error, children }: { title: string; saved: boolean; error?: string; children: ReactNode }) {
  return (
    <section className="mx-auto max-w-2xl">
      <Link href="/admin/content" className="text-sm underline">All content</Link>
      <h1 className="mt-2 mb-4 text-2xl font-bold">{title}</h1>
      {saved && <p role="status" className="mb-4">Saved.</p>}
      {error && <p role="alert" className="mb-4 text-danger">{error}</p>}
      {children}
    </section>
  );
}
