import type { Metadata } from "next";
import Link from "next/link";
import { formLead, formPanel, link, pageTitle } from "@/components/ui/styles";
import { ActionForm } from "@/components/action-form";
import { field } from "@/components/form-styles";
import { submitContact } from "./actions";

export const metadata: Metadata = { title: "Contact us", description: "Reach the Taskonomy team, also if you cannot sign in." };

export default function ContactPage() {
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
