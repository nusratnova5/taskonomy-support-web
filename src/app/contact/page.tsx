import { pageTitle } from "@/components/ui/styles";
import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { field } from "@/components/form-styles";
import { submitContact } from "./actions";

export const metadata: Metadata = { title: "Contact us", description: "Reach the Taskonomy team, also if you cannot sign in." };

export default function ContactPage() {
  return (
    <section className="mx-auto max-w-md rounded-panel border border-border bg-surface p-6 sm:p-8">
      <h1 className={pageTitle}>Contact us</h1>
      <p className="mt-2 mb-4 text-muted-foreground">
        For when you cannot sign in. If you can, <Link href="/tickets/new" className="underline">open a ticket</Link> instead.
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
