import { Plus, Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminLoading, AdminPage, CardHeader } from "@/components/ui/admin-page";
import { buttonClass } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { ActionForm } from "@/components/action-form";
import { field } from "@/components/form-styles";
import { getDb } from "@/db/client";
import { listTags } from "@/db/tags";
import { listTeam } from "@/db/team";
import { TEAM_PAGES } from "@/lib/team/pages";
import { requireAdmin } from "@/lib/auth/session";
import { addMember, deleteTicketTag, dropMember, mergeTicketTag, renameTicketTag, resendInvite } from "./actions";

export const metadata: Metadata = { title: "Team", robots: { index: false } };

export default function MembersPage({ searchParams }: PageProps<"/team/members">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Team searchParams={searchParams} />
    </Suspense>
  );
}

const row = (active: boolean) =>
  `relative -mx-3 flex flex-wrap items-center gap-3 rounded-field px-3 py-3 transition-colors duration-[120ms] hover:bg-tint hover:[&_.bg-muted]:bg-surface ${active ? "bg-tint [&_.bg-muted]:bg-surface" : ""}`;
/** Covers the whole row, so a click anywhere on it opens the form. */
const rowLink = "min-w-0 flex-1 basis-48 break-all font-medium after:absolute after:inset-0 after:rounded-field";

function ChangeLink({ href, name }: { href: string; name: string }) {
  return (
    <Link href={href} className="rounded-control px-3 py-1 text-sm font-medium text-brand transition-colors duration-[120ms] hover:bg-tint">
      Change<span className="sr-only"> {name}</span>
    </Link>
  );
}

type Member = Awaited<ReturnType<typeof listTeam>>[number];
type TicketTag = Awaited<ReturnType<typeof listTags>>[number];

const tickets = (count: number) => `${count} ${count === 1 ? "ticket" : "tickets"}`;

function access(member: Member) {
  if (member.role === "admin") return "Every page";
  const extra = [...(member.scope === "all" ? ["All tickets"] : []), ...TEAM_PAGES.filter((page) => member.pages.includes(page.key)).map((page) => page.label)];
  return extra.length ? `Inbox, ${extra.join(", ")}` : "Inbox only";
}

async function Team({ searchParams }: Pick<PageProps<"/team/members">, "searchParams">) {
  const me = await requireAdmin();
  const [team, tags] = await Promise.all([listTeam(getDb()), listTags(getDb())]);
  // "Change" on a row comes back here with that address, which fills the form below.
  const { edit, tag: tagParam, merged } = await searchParams;
  const editing = typeof edit === "string" ? team.find((member) => member.email === edit) : undefined;
  const editingTag = typeof tagParam === "string" ? tags.find((tag) => String(tag.id) === tagParam) : undefined;
  return (
    <AdminPage
      title="Team"
      description="Who is on the team, which pages each person can open, and the tags they use."
    >
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Members team={team} me={me.email} editing={editing?.email} />
          <Tags tags={tags} editing={editingTag?.id} />
        </div>
        <div className="space-y-6">
          {editingTag && <TagForm tag={editingTag} others={tags.filter((tag) => tag.id !== editingTag.id)} merged={merged === "1"} />}
          <AccessForm editing={editing} />
        </div>
      </div>
    </AdminPage>
  );
}

function Members({ team, me, editing }: { team: Member[]; me: string; editing?: string }) {
  return (
    <Panel>
      <CardHeader title="Members" count={team.length} action={
          editing && (
            <Link href="/team/members" aria-label="Add someone" className="group relative inline-flex size-8 items-center justify-center rounded-full bg-brand text-brand-foreground hover:brightness-110 focus-visible:brightness-110">
              <Plus className="size-4" aria-hidden />
              <span role="tooltip" className="pointer-events-none absolute right-0 top-full z-10 mt-1 whitespace-nowrap rounded-control bg-foreground px-2 py-1 text-xs text-background opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">Add someone</span>
            </Link>
          )
        } />
      <ul className="space-y-1">
        {team.map((member) => {
          const name = member.name || member.email;
          const self = member.email === me;
          const href = `/team/members?edit=${encodeURIComponent(member.email)}`;
          return (
            <li key={member.email} className={row(editing === member.email)}>
              <Avatar name={name} className="size-9 text-xs" />
              <Link href={href} className={rowLink}>
                {name}
                {member.name && <span className="block text-sm font-normal text-muted-foreground">{member.email}</span>}
                <span className="block text-sm font-normal text-muted-foreground">{access(member)}</span>
              </Link>
              <span className="flex items-center gap-2">
                <Badge tone={member.role === "admin" ? "brand" : "neutral"}>{member.role === "admin" ? "Admin" : "Agent"}</Badge>
                {self && <Badge>You</Badge>}
                {!member.joined && <Badge tone="warning">Not signed up yet</Badge>}
              </span>
              <span className="relative z-10 flex min-w-36 items-center gap-1">
                <ChangeLink href={href} name={name} />
                {!member.joined && (
                  <ActionForm action={resendInvite} submit="Resend invite" done="Invite sent." inline>
                    <input type="hidden" name="email" value={member.email} />
                  </ActionForm>
                )}
                {/* Not offered for yourself: you would lock yourself out of this page. */}
                {!self && (
                  <ActionForm action={dropMember} submit={`Remove ${name}`} danger confirm={`Remove ${name} from the team? They lose access to the team area straight away.`} inline>
                    <input type="hidden" name="email" value={member.email} />
                  </ActionForm>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function Tags({ tags, editing }: { tags: TicketTag[]; editing?: number }) {
  return (
    <Panel>
      <CardHeader title="Ticket tags" count={tags.length} />
      {tags.length === 0 && <p className="text-sm text-muted-foreground">No tags yet. Add one from a ticket.</p>}
      <ul className="space-y-1">
        {tags.map((tag) => (
          <li key={tag.id} className={row(editing === tag.id)}>
            <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-tint text-brand"><Tag className="size-4" /></span>
            <Link href={`/team/members?tag=${tag.id}`} className={rowLink}>
              {tag.name}
            </Link>
            <Badge>{tickets(tag.uses)}</Badge>
            <span className="relative z-10 flex min-w-36 items-center gap-1">
              <ChangeLink href={`/team/members?tag=${tag.id}`} name={tag.name} />
              <ActionForm action={deleteTicketTag} submit={`Delete ${tag.name}`} danger confirm={`Delete the tag "${tag.name}"? It is taken off ${tickets(tag.uses)}.`} inline>
                <input type="hidden" name="id" value={tag.id} />
              </ActionForm>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** `merged`: another tag was just merged into this one. */
function TagForm({ tag, others, merged }: { tag: TicketTag; others: TicketTag[]; merged: boolean }) {
  return (
    <Panel>
      <CardHeader title="Change tag" action={<Link href="/team/members" className={buttonClass("quiet", false, "sm")}>Cancel</Link>} />
      <ActionForm action={renameTicketTag} submit="Rename" done="Saved." saved={merged && "Merged."} fieldsKey={`${tag.id}-${tag.name}`}>
        <input type="hidden" name="id" value={tag.id} />
        <label className="block">
          Name
          <input name="name" defaultValue={tag.name} required maxLength={30} className={field} />
        </label>
      </ActionForm>
      {others.length > 0 && (
        <div className="mt-6 border-t border-border pt-6">
          <h3 className="font-semibold">Merge into another tag</h3>
          <p className="mt-1 mb-4 text-sm text-muted-foreground">
            Moves its {tickets(tag.uses)} onto the tag you choose and deletes “{tag.name}”. This cannot be undone.
          </p>
          <ActionForm action={mergeTicketTag} submit="Merge" confirm={`Merge "${tag.name}" into the chosen tag? "${tag.name}" is deleted.`} fieldsKey={`merge-${tag.id}-${others.length}`}>
            <input type="hidden" name="id" value={tag.id} />
            <label className="block">
              Merge into
              <Select name="into" required options={others.map((t) => ({ value: String(t.id), label: t.name }))} />
            </label>
          </ActionForm>
        </div>
      )}
    </Panel>
  );
}

function AccessForm({ editing }: { editing?: Member }) {
  return (
    <Panel>
      <CardHeader
        title={editing ? "Change access" : "Add someone"}
        action={editing && <Link href="/team/members" className={buttonClass("quiet", false, "sm")}>Cancel</Link>}
      />
      <ActionForm action={addMember} submit={editing ? "Save" : "Add to the team"} done={editing ? "Saved." : "Added."} fieldsKey={editing?.email ?? "new"}>
        <label className="block">
          Email
          {/* Read-only while changing: the same save updates whoever has this address. */}
          <input type="email" name="email" autoComplete="off" required maxLength={200} defaultValue={editing?.email} readOnly={Boolean(editing)} className={field} />
          {!editing && <span className="mt-2 block text-sm text-muted-foreground">They need a support account with this email. If they do not have one, ask them to create it on the support site.</span>}
        </label>
        <label className="block">
          Role
          <Select name="role" defaultValue={editing?.role ?? "agent"} options={[{ value: "agent", label: "Agent" }, { value: "admin", label: "Admin" }]} />
        </label>
        <fieldset>
          <legend>Other pages they can open</legend>
          <p className="mt-1 text-sm text-muted-foreground">Everyone can use the inbox, but agents only see tickets assigned to them unless All tickets is ticked. Admins can open every page and see every ticket.</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {/* Unticked sends "assigned"; ticked sends "all" after it, and the later value wins. */}
            <input type="hidden" name="scope" value="assigned" />
            <label className="flex min-h-6 cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" name="scope" value="all" defaultChecked={editing?.scope === "all"} className="size-4" />
              All tickets
            </label>
            {TEAM_PAGES.map((page) => (
              <label key={page.key} className="flex min-h-6 cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" name="pages" value={page.key} defaultChecked={editing?.pages.includes(page.key)} className="size-4" />
                {page.label}
              </label>
            ))}
          </div>
        </fieldset>
      </ActionForm>
    </Panel>
  );
}
