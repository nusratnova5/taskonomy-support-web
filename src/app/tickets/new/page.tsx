import { pageTitle } from "@/components/ui/styles";
import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { FilePicker } from "@/components/file-picker";
import { field } from "@/components/form-styles";
import { Select } from "@/components/ui/select";
import { getDb } from "@/db/client";
import { topics } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";
import { submitTicket } from "../actions";
import { Subject } from "./subject";

export const metadata: Metadata = { title: "New ticket", robots: { index: false } };

export default function NewTicketPage() {
  return (
    <section>
      <h1 className={`mb-4 ${pageTitle}`}>New ticket</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <NewTicket />
      </Suspense>
    </section>
  );
}

async function NewTicket() {
  const user = await requireUser("/tickets/new");
  const topicList = await getDb().select({ id: topics.id, title: topics.title }).from(topics).orderBy(asc(topics.position));
  return (
    <ActionForm key={user.id} action={submitTicket} submit="Send">
      <label className="block">
        Topic
        <Select name="topicId" options={[{ value: "", label: "Not sure" }, ...topicList.map((topic) => ({ value: String(topic.id), label: topic.title }))]} />
      </label>
      <Subject />
      <label className="block">
        Description
        <textarea name="body" required rows={8} maxLength={10000} className={field} />
      </label>
      <FilePicker />
    </ActionForm>
  );
}
