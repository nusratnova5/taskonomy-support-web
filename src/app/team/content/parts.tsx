import type { ReactNode } from "react";
import { AdminPage } from "@/components/ui/admin-page";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { field } from "@/components/form-styles";

export const STATES = [
  { value: "draft", label: "Draft (hidden)" },
  { value: "published", label: "Published" },
];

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
    <div className="grid grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] gap-4">
      <Field label="Topic">
        <Select name="topicId" required defaultValue={value ? String(value.topicId) : ""} options={topics.map((topic) => ({ value: String(topic.id), label: topic.title }))} />
      </Field>
      <Field label="State">
        <Select name="status" defaultValue={value?.status ?? "draft"} options={STATES} />
      </Field>
      <Field label="Order (lowest first)">
        <input type="number" name="position" min={0} max={10000} defaultValue={value?.position ?? 0} className={field} />
      </Field>
    </div>
  );
}

/** The form fills the width; anything beside it (a preview, delete) sits in a side column on wide screens. */
export function EditorPage({ title, error, children, aside }: { title: string; error?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <AdminPage title={title} crumbs={[{ href: "/team/content", label: "Content" }]}>
      {error && <p role="alert" className="mb-4 text-danger">{error}</p>}
      <div className={`grid items-start gap-6 ${aside ? "xl:grid-cols-[minmax(0,1fr)_28rem]" : ""}`}>
        <Panel className="sm:p-6">{children}</Panel>
        {aside && <div className="space-y-6">{aside}</div>}
      </div>
    </AdminPage>
  );
}
