import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { FilePicker } from "@/components/file-picker";
import { field } from "@/components/form-styles";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { getDb } from "@/db/client";
import { listTopics } from "@/db/topics";
import { requireUser } from "@/lib/auth/session";
import { publicName } from "@/lib/forum/public";
import { startVisibility } from "@/lib/tickets/rules";
import { submitTicket } from "../actions";
import { Subject } from "./subject";

export const metadata: Metadata = { title: "New ticket", robots: { index: false } };

const choice = "flex cursor-pointer items-start gap-3 rounded-field border border-border bg-surface p-4 transition-colors duration-[120ms] hover:border-input has-checked:border-brand has-checked:bg-tint";

export default function NewTicketPage({ searchParams }: PageProps<"/tickets/new">) {
  return (
    <section className="mx-auto w-full max-w-160">
      <PageHeader title="New ticket" />
      <Suspense fallback={<p className="late">Loading…</p>}>
        <NewTicket searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function NewTicket({ searchParams }: Pick<PageProps<"/tickets/new">, "searchParams">) {
  const visibility = startVisibility(await searchParams);
  const user = await requireUser(visibility === "public" ? "/tickets/new?visibility=public" : "/tickets/new");
  const topicList = await listTopics(getDb());
  return (
    <ActionForm key={`${user.id}-${visibility}`} action={submitTicket} submit="Send">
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
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <label className={choice}>
            <input type="radio" name="visibility" value="private" defaultChecked={visibility === "private"} className="mt-1 accent-brand" />
            <span>
              <span className="font-medium">Private</span>
              <span className="mt-1 block text-sm text-muted-foreground">Only you and the Taskonomy team.</span>
            </span>
          </label>
          <label className={choice}>
            <input type="radio" name="visibility" value="public" defaultChecked={visibility === "public"} className="mt-1 accent-brand" />
            <span>
              <span className="font-medium">Public</span>
              <span className="mt-1 block text-sm text-muted-foreground">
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
