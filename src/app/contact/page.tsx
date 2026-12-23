import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { formLead, formPanel, link, pageTitle } from "@/components/ui/styles";
import { ActionForm } from "@/components/action-form";
import { field } from "@/components/form-styles";
import { Select } from "@/components/ui/select";
import { topicOptions } from "@/lib/content/cached";
import { submitContact } from "./actions";

export const metadata: Metadata = { title: "Contact us", description: "Reach the Taskonomy team, also if you cannot sign in." };

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

export default async function ContactPage() {
  // Read for each visit (from cache), so the site builds without a database.
  await connection();
  const topicList = await topicOptions();
  return (
    <section className={`${formPanel} max-w-lg`}>
      <h1 className={pageTitle}>Contact us</h1>
      <p className={`${formLead} mb-6`}>
        For when you cannot sign in. If you can, <Link href="/tickets/new" className={link}>send a new ticket</Link> instead.
      </p>
      <ActionForm action={submitContact} submit="Send" done="Thank you.">
        <label className="block">
          Name
          <input name="name" required maxLength={100} autoComplete="name" className={field} />
        </label>
        <label className="block">
          Email
          <input type="email" name="email" required maxLength={200} autoComplete="email" className={field} />
        </label>
        <label className="block">
          Topic
          <Select name="topicId" options={[{ value: "", label: "Not sure" }, ...topicList.map((topic) => ({ value: String(topic.id), label: topic.title }))]} />
        </label>
        <label className="block">
          How can we help?
          <textarea name="message" required rows={7} maxLength={5000} className={field} />
        </label>
        <div hidden>
          <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>
      </ActionForm>
    </section>
  );
}
