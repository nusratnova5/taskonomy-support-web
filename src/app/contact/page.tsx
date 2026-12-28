import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { formLead, link, pageTitle } from "@/components/ui/styles";
import { ActionForm } from "@/components/action-form";
import { field } from "@/components/form-styles";
import { Select } from "@/components/ui/select";
import { getSessionUser } from "@/lib/auth/session";
import { topicOptions } from "@/lib/content/cached";
import { submitContact } from "./actions";

export const metadata: Metadata = { title: "Contact us", description: "Write to the Taskonomy team, with or without an account." };

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

export default async function ContactPage() {
  // Read for each visit (from cache), so the site builds without a database.
  await connection();
  // Someone who is signed in follows the answer on the site, so they need not fill in who they are.
  if (await getSessionUser()) redirect("/tickets/new");
  const topicList = await topicOptions();
  return (
    // `group`: the introduction is hidden once a message is sent.
    <section className="group mx-auto w-full max-w-md py-6 sm:py-12">
      <h1 className={pageTitle}>Contact us</h1>
      <div className="group-has-[[data-sent]]:hidden">
        <p className={formLead}>Tell us what went wrong. A person from our team replies by email, and you do not need an account.</p>
        <p className="mt-2 mb-8 text-sm text-muted-foreground">
          Already have an account? <Link href="/login?next=/tickets/new" className={link}>Sign in</Link> to follow your questions in one place.
        </p>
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
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            Name
            <input name="name" required maxLength={100} autoComplete="name" className={field} />
          </label>
          <label className="block">
            Email
            <input type="email" name="email" required maxLength={200} autoComplete="email" className={field} />
          </label>
        </div>
        <label className="block">
          How can we help?
          <textarea name="message" required rows={5} maxLength={5000} placeholder="What were you trying to do? What happened instead?" className={field} />
        </label>
        <label className="block">
          Topic (optional)
          <Select name="topicId" options={[{ value: "", label: "Not sure" }, ...topicList.map((topic) => ({ value: String(topic.id), label: topic.title }))]} />
        </label>
        <div hidden>
          <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>
      </ActionForm>
    </section>
  );
}
