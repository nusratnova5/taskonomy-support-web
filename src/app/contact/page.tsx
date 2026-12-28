import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Clock, Mail, PenLine } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { SplitPage } from "@/components/split-page";
import { formLead, link, sectionTitle } from "@/components/ui/styles";
import { ActionForm } from "@/components/action-form";
import { field } from "@/components/form-styles";
import { Select } from "@/components/ui/select";
import { getSessionUser } from "@/lib/auth/session";
import { topicOptions } from "@/lib/content/cached";
import { submitContact } from "./actions";

export const metadata: Metadata = { title: "Contact us", description: "Write to the Taskonomy team, with or without an account." };

const ASIDE = {
  heading: "Tell us what is wrong",
  points: [
    { icon: PenLine, title: "Write it in your own words", text: "What you were trying to do, and what happened instead." },
    { icon: Mail, title: "We reply by email", text: "A person from our team answers you there." },
    { icon: Clock, title: "No account needed", text: "Sign in only if you want every answer in one place." },
  ],
};

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

export default async function ContactPage() {
  // Read for each visit (from cache), so the site builds without a database.
  await connection();
  // Someone who is signed in follows the answer on the site, so they need not fill in who they are.
  if (await getSessionUser()) redirect("/tickets/new");
  const topicList = await topicOptions();
  return (
    <SplitPage title="Contact us" aside={ASIDE}>
      {/* Only for writing the message: once it is sent, the choice is made. */}
      <div className="group-has-[[data-sent]]:hidden">
        <p className={formLead}>Tell us what is wrong and a person from our team will reply by email.</p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-field bg-tint p-4">
          <p className="min-w-0 flex-1 basis-56 text-sm"><span className="font-medium">Do you have a support account?</span> Sign in to see all your questions and answers in one place.</p>
          <Link href="/login?next=/tickets/new" className={buttonClass("secondary")}>Sign in</Link>
        </div>
        <h2 className={`mt-8 mb-4 ${sectionTitle}`}>No account? Write to us here</h2>
      </div>
      <ActionForm
        action={submitContact}
        submit="Send"
        done="Thank you. We got your message."
        after={
          <>
            <p>We sent you an email with a private link. Open it to read our answer and to reply. Nothing there after a few minutes? Check your spam folder.</p>
            <p>While you wait, you can <Link href="/docs" className={link}>look through the guides</Link>.</p>
          </>
        }
      >
        <label className="block">
          Your name
          <input name="name" required maxLength={100} autoComplete="name" className={field} />
        </label>
        <label className="block">
          Your email, so we can reply
          <input type="email" name="email" required maxLength={200} autoComplete="email" className={field} />
        </label>
        <label className="block">
          What do you need help with?
          <textarea name="message" required rows={6} maxLength={5000} placeholder="What were you trying to do? What happened instead?" className={field} />
        </label>
        <label className="block">
          Topic (optional)
          <Select name="topicId" options={[{ value: "", label: "Not sure" }, ...topicList.map((topic) => ({ value: String(topic.id), label: topic.title }))]} />
        </label>
        <div hidden>
          <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>
      </ActionForm>
    </SplitPage>
  );
}
