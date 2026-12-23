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
import { publicName } from "@/lib/forum/public";
import { submitTicket } from "../actions";
import { Subject } from "./subject";

export const metadata: Metadata = { title: "New ticket", robots: { index: false } };

const choice = "flex cursor-pointer items-start gap-3 rounded-field border border-border bg-surface p-4 transition-colors duration-[120ms] hover:border-input has-checked:border-brand has-checked:bg-tint";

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
      <fieldset>
        <legend className="text-sm font-medium">Who can see this?</legend>
        <div className="mt-1.5 grid gap-3 sm:grid-cols-2">
          <label className={choice}>
            <input type="radio" name="visibility" value="private" defaultChecked className="mt-1 accent-brand" />
            <span>
              <span className="font-medium">Private</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">Only you and the Taskonomy team.</span>
            </span>
          </label>
          <label className={choice}>
            <input type="radio" name="visibility" value="public" className="mt-1 accent-brand" />
            <span>
              <span className="font-medium">Public</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">
                Anyone on the internet, including search engines. Posted as &ldquo;{publicName(user.name, "customer")}&rdquo;
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">Do not include passwords, payment details or private information.</span>
            </span>
          </label>
        </div>
      </fieldset>
    </ActionForm>
  );
}
