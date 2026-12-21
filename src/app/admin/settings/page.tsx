import { pageTitle, sectionTitle } from "@/components/ui/styles";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { field } from "@/components/form-styles";
import { getDb } from "@/db/client";
import { listTags } from "@/db/tags";
import { listTeam } from "@/db/team";
import { requireAgent } from "@/lib/auth/session";
import { addMember, deleteTicketTag, dropMember, renameTicketTag } from "./actions";

export const metadata: Metadata = { title: "Team settings", robots: { index: false } };

export default function SettingsPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  if ((await requireAgent()).role !== "admin") notFound();
  const [team, tags] = await Promise.all([listTeam(getDb()), listTags(getDb())]);
  return (
    <section className="mx-auto max-w-2xl">
      <p className="flex gap-4 text-sm">
        <Link href="/admin" className="underline">All tickets</Link>
        <Link href="/admin/design" className="underline">Design system</Link>
      </p>
      <h1 className={`mt-2 mb-4 ${pageTitle}`}>Team</h1>
      <ul className="divide-y divide-border">
        {team.map((member) => (
          <li key={member.email} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <span className="break-all">
              {member.email} <span className="text-sm text-muted-foreground">({member.role})</span>
            </span>
            <ActionForm action={dropMember} submit={`Remove ${member.email}`} inline>
              <input type="hidden" name="email" value={member.email} />
            </ActionForm>
          </li>
        ))}
      </ul>
      <h2 className={`mt-8 mb-2 ${sectionTitle}`}>Add or change someone</h2>
      <ActionForm action={addMember} submit="Save" done="Saved.">
        <label className="block">
          Email they sign up with here
          <input type="email" name="email" required maxLength={200} className={field} />
        </label>
        <label className="block">
          Role
          <select name="role" defaultValue="agent" className={field}>
            <option value="agent">Agent: tickets and content</option>
            <option value="admin">Admin: also manages the team</option>
          </select>
        </label>
      </ActionForm>
      <h2 className={`mt-10 mb-2 ${sectionTitle}`}>Ticket tags</h2>
      {tags.length === 0 && <p className="text-muted-foreground">No tags yet. Add one from a ticket.</p>}
      <ul className="divide-y divide-border">
        {tags.map((tag) => (
          <li key={tag.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <ActionForm action={renameTicketTag} submit="Rename" fieldsKey={tag.name} inline>
              <input type="hidden" name="id" value={tag.id} />
              <input name="name" defaultValue={tag.name} required maxLength={30} aria-label={`Name of tag ${tag.name}`} className={field} />
            </ActionForm>
            <span className="text-sm text-muted-foreground">{tag.uses} {tag.uses === 1 ? "ticket" : "tickets"}</span>
            <ActionForm action={deleteTicketTag} submit={`Delete ${tag.name}`} inline>
              <input type="hidden" name="id" value={tag.id} />
            </ActionForm>
          </li>
        ))}
      </ul>
    </section>
  );
}
