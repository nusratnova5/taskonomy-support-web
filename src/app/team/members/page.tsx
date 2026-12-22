import { Tag } from "lucide-react";
import { AdminLoading, AdminPage, CardHeader } from "@/components/ui/admin-page";
import { buttonClass } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { field } from "@/components/form-styles";
import { getDb } from "@/db/client";
import { listTags } from "@/db/tags";
import { listTeam } from "@/db/team";
import { TEAM_PAGES } from "@/lib/team/pages";
import { requireAgent } from "@/lib/auth/session";
import { addMember, deleteTicketTag, dropMember, mergeTicketTag, renameTicketTag } from "./actions";

export const metadata: Metadata = { title: "Team", robots: { index: false } };

export default function MembersPage({ searchParams }: PageProps<"/team/members">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Team searchParams={searchParams} />
    </Suspense>
  );
}

async function Team({ searchParams }: Pick<PageProps<"/team/members">, "searchParams">) {
  const me = await requireAgent();
  if (me.role !== "admin") notFound();
  const [team, tags] = await Promise.all([listTeam(getDb()), listTags(getDb())]);
  // "Change" on a row comes back here with that address, which fills the form below.
  const { edit, tag: tagParam } = await searchParams;
  const editing = typeof edit === "string" ? team.find((member) => member.email === edit) : undefined;
  const editingTag = typeof tagParam === "string" ? tags.find((tag) => String(tag.id) === tagParam) : undefined;
  return (
    <AdminPage
      title="Team"
      description="Who is on the team, which pages each person can open, and the tags they use."
    >
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Panel>
            <CardHeader title="Members" count={team.length} />
            <ul className="space-y-1">
              {team.map((member) => {
                const self = member.email === me.email;
                return (
                  <li key={member.email} className={`relative -mx-3 flex flex-wrap items-center gap-3 rounded-field px-3 py-3 transition-colors duration-[120ms] hover:bg-tint hover:[&_.bg-muted]:bg-surface ${editing?.email === member.email ? "bg-tint [&_.bg-muted]:bg-surface" : ""}`}>
                    <Avatar name={member.email} className="size-9 text-xs" />
                    <Link href={`/team/members?edit=${encodeURIComponent(member.email)}`} className="min-w-0 flex-1 basis-48 break-all font-medium after:absolute after:inset-0 after:rounded-field">
                      {member.email}
                      <span className="block text-sm font-normal text-muted-foreground">
                        {member.role === "admin" ? "Every page" : member.pages.length ? `Inbox, ${TEAM_PAGES.filter((p) => member.pages.includes(p.key)).map((p) => p.label).join(", ")}` : "Inbox only"}
                      </span>
                    </Link>
                    <span className="flex items-center gap-1.5">
                      <Badge tone={member.role === "admin" ? "brand" : "neutral"}>{member.role === "admin" ? "Admin" : "Agent"}</Badge>
                      {self && <Badge>You</Badge>}
                    </span>
                    <span className="relative z-10 flex min-w-36 items-center justify-end gap-1">
                      <Link href={`/team/members?edit=${encodeURIComponent(member.email)}`} className="rounded-control px-2.5 py-1 text-sm font-medium text-brand transition-colors duration-[120ms] hover:bg-tint">
                        Change<span className="sr-only"> {member.email}</span>
                      </Link>
                      {/* Not offered for yourself: you would lock yourself out of this page. */}
                      {!self && (
                        <ActionForm action={dropMember} submit={`Remove ${member.email}`} danger confirm={`Remove ${member.email} from the team? They lose access to the team area straight away.`} inline>
                          <input type="hidden" name="email" value={member.email} />
                        </ActionForm>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Panel>
          <Panel>
            <CardHeader title="Ticket tags" count={tags.length} />
            {tags.length === 0 && <p className="text-sm text-muted-foreground">No tags yet. Add one from a ticket.</p>}
            <ul className="space-y-1">
              {tags.map((tag) => (
                <li key={tag.id} className={`relative -mx-3 flex flex-wrap items-center gap-3 rounded-field px-3 py-3 transition-colors duration-[120ms] hover:bg-tint hover:[&_.bg-muted]:bg-surface ${editingTag?.id === tag.id ? "bg-tint [&_.bg-muted]:bg-surface" : ""}`}>
                  <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-tint text-brand"><Tag className="size-4" /></span>
                  <Link href={`/team/members?tag=${tag.id}`} className="min-w-0 flex-1 basis-48 break-all font-medium after:absolute after:inset-0 after:rounded-field">
                    {tag.name}
                  </Link>
                  <Badge>{tag.uses} {tag.uses === 1 ? "ticket" : "tickets"}</Badge>
                  <span className="relative z-10 flex min-w-36 items-center justify-end gap-1">
                    <Link href={`/team/members?tag=${tag.id}`} className="rounded-control px-2.5 py-1 text-sm font-medium text-brand transition-colors duration-[120ms] hover:bg-tint">
                      Change<span className="sr-only"> {tag.name}</span>
                    </Link>
                    <ActionForm action={deleteTicketTag} submit={`Delete ${tag.name}`} danger confirm={`Delete the tag "${tag.name}"? It is taken off ${tag.uses} ${tag.uses === 1 ? "ticket" : "tickets"}.`} inline>
                      <input type="hidden" name="id" value={tag.id} />
                    </ActionForm>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        <div className="space-y-6">
          {editingTag && (
            <Panel>
              <CardHeader title="Change tag" action={<Link href="/team/members" className={buttonClass("quiet", false, "sm")}>Cancel</Link>} />
              <ActionForm action={renameTicketTag} submit="Rename" done="Saved." fieldsKey={`${editingTag.id}-${editingTag.name}`}>
                <input type="hidden" name="id" value={editingTag.id} />
                <label className="block">
                  Name
                  <input name="name" defaultValue={editingTag.name} required maxLength={30} className={field} />
                </label>
              </ActionForm>
              {tags.length > 1 && (
                <div className="mt-6 border-t border-border pt-5">
                  <h3 className="font-semibold">Merge into another tag</h3>
                  <p className="mt-1 mb-4 text-sm text-muted-foreground">
                    Moves its {editingTag.uses} {editingTag.uses === 1 ? "ticket" : "tickets"} onto the tag you choose and deletes “{editingTag.name}”. This cannot be undone.
                  </p>
                  <ActionForm action={mergeTicketTag} submit="Merge" done="Merged." confirm={`Merge "${editingTag.name}" into the chosen tag? "${editingTag.name}" is deleted.`} fieldsKey={`merge-${editingTag.id}-${tags.length}`}>
                    <input type="hidden" name="id" value={editingTag.id} />
                    <label className="block">
                      Merge into
                      <Select name="into" required options={tags.filter((t) => t.id !== editingTag.id).map((t) => ({ value: String(t.id), label: t.name }))} />
                    </label>
                  </ActionForm>
                </div>
              )}
            </Panel>
          )}
          <Panel>
            <CardHeader
              title={editing ? "Change access" : "Add someone"}
              action={editing && <Link href="/team/members" className={buttonClass("quiet", false, "sm")}>Cancel</Link>}
            />
            <ActionForm action={addMember} submit="Save" done="Saved." fieldsKey={editing?.email ?? "new"}>
              <label className="block">
                Email they sign up with here
                {/* Read-only while changing: the same save updates whoever has this address. */}
                <input type="email" name="email" required maxLength={200} defaultValue={editing?.email} readOnly={Boolean(editing)} className={field} />
              </label>
              <label className="block">
                Role
                <Select name="role" defaultValue={editing?.role ?? "agent"} options={[{ value: "agent", label: "Agent: works tickets" }, { value: "admin", label: "Admin: also manages the team" }]} />
              </label>
              <label className="block">
                Tickets they can open
                <Select name="scope" defaultValue={editing?.scope ?? "all"} options={[{ value: "all", label: "All tickets" }, { value: "assigned", label: "Only tickets assigned to them (agents)" }]} />
                <span className="mt-1.5 block text-sm text-muted-foreground">Agents limited to their own tickets see no unassigned ones, so assign tickets to them. Admins always see everything.</span>
              </label>
              <fieldset>
                <legend>Other pages they can open</legend>
                <p className="mt-1 text-sm text-muted-foreground">Everyone can use the inbox. Admins can open every page.</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {TEAM_PAGES.map((page) => (
                    <label key={page.key} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" name="pages" value={page.key} defaultChecked={editing?.pages.includes(page.key)} className="size-4" />
                      {page.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            </ActionForm>
          </Panel>
        </div>
      </div>
    </AdminPage>
  );
}
