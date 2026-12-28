import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { heroTitle, link } from "@/components/ui/styles";
import { ActionForm } from "@/components/action-form";
import { field } from "@/components/form-styles";
import { Select } from "@/components/ui/select";
import { getSessionUser } from "@/lib/auth/session";
import { topicOptions } from "@/lib/content/cached";
import { submitContact } from "./actions";

export const metadata: Metadata = { title: "Contact us", description: "Write to the Taskonomy team, with or without an account." };

/** What a visitor may want to know before writing. The first two come from the Taskonomy website. */
const FACTS = [
  { name: "One workspace", text: "Projects, time, attendance, leave, sales and finance, across 18 modules." },
  { name: "Free to start", text: "Free for up to 5 people. Paid plans start with a 7-day free trial, and guests are free." },
  { name: "Guides first", text: "Step-by-step help for every module. Many answers are already there." },
  { name: "Replies by email", text: "A person from our team writes back to you." },
];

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
    <section className="group grid w-full items-start gap-12 py-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16 lg:py-12">
      <div className="group-has-[[data-sent]]:hidden lg:sticky lg:top-22">
        <h1 className={heroTitle}>Talk to the Taskonomy team</h1>
        <p className="mt-4 max-w-lg text-heading text-muted-foreground">Questions about projects, time, attendance, leave, sales or finance? Write to us and a person replies by email. You do not need an account.</p>
        <dl className="mt-12 hidden max-w-xl lg:block divide-y divide-border border-y border-border">
          {FACTS.map(({ name, text }) => (
            <div key={name} className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-6">
              <dt className="font-medium">{name}</dt>
              <dd className="text-muted-foreground">{text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-muted-foreground lg:mt-6">
          Already have an account? <Link href="/login?next=/tickets/new" className={link}>Sign in</Link> to follow your questions in one place.
        </p>
      </div>
      <div className="w-full max-w-lg lg:max-w-none">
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
      </div>
    </section>
  );
}
