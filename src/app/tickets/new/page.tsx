import { pageTitle } from "@/components/ui/styles";
import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { FilePicker } from "@/components/file-picker";
import { field } from "@/components/form-styles";
import { getDb } from "@/db/client";
import { topics } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";
import { PRIORITIES, PRIORITY_LABEL } from "@/lib/tickets/rules";
import { submitTicket } from "../actions";
import { Subject } from "./subject";

export const metadata: Metadata = { title: "New ticket", robots: { index: false } };

export default function NewTicketPage() {
  return (
    <section className="mx-auto max-w-2xl">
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
        <select name="topicId" className={field} defaultValue="">
          <option value="">Not sure</option>
          {topicList.map((topic) => <option key={topic.id} value={topic.id}>{topic.title}</option>)}
        </select>
      </label>
      <Subject />
      <label className="block">
        Description
        <textarea name="body" required rows={8} maxLength={10000} className={field} />
      </label>
      <label className="block">
        Priority
        <select name="priority" defaultValue="normal" className={field}>
          {PRIORITIES.map((priority) => <option key={priority} value={priority}>{PRIORITY_LABEL[priority]}</option>)}
        </select>
      </label>
      <FilePicker />
    </ActionForm>
  );
}
