import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { FilePicker } from "@/components/file-picker";
import { field } from "@/components/form-styles";
import { Select } from "@/components/ui/select";
import { getDb } from "@/db/client";
import { listTopics } from "@/db/topics";
import { requireUser } from "@/lib/auth/session";
import { publicName } from "@/lib/forum/public";
import { startVisibility } from "@/lib/tickets/rules";
import { submitTicket } from "../actions";
import { Audience, NewTicketLayout } from "./audience";
import { Subject } from "./subject";

export const metadata: Metadata = { title: "New ticket", robots: { index: false } };

export default function NewTicketPage({ searchParams }: PageProps<"/tickets/new">) {
  return (
    <Suspense fallback={<p className="late">Loading…</p>}>
      <NewTicket searchParams={searchParams} />
    </Suspense>
  );
}

async function NewTicket({ searchParams }: Pick<PageProps<"/tickets/new">, "searchParams">) {
  const visibility = startVisibility(await searchParams);
  const user = await requireUser(visibility === "public" ? "/tickets/new?visibility=public" : "/tickets/new");
  const topicList = await listTopics(getDb());
  return (
    <NewTicketLayout key={`${user.id}-${visibility}`} start={visibility}>
      <ActionForm action={submitTicket} submit="Send">
        <Audience postedAs={publicName(user.name, "customer")} />
        <Subject />
        <label className="block">
          Tell us more
          <textarea name="body" required rows={6} maxLength={10000} placeholder="What were you trying to do? What happened instead?" className={field} />
        </label>
        <FilePicker />
        <label className="block">
          Topic (optional)
          <Select name="topicId" options={[{ value: "", label: "Not sure" }, ...topicList.map((topic) => ({ value: String(topic.id), label: topic.title }))]} />
        </label>
      </ActionForm>
    </NewTicketLayout>
  );
}
