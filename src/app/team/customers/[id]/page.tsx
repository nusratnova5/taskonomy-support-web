import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { AdminLoading, AdminPage, CardHeader } from "@/components/ui/admin-page";
import { Badge } from "@/components/ui/badge";
import { Panel } from "@/components/ui/panel";
import { getDb } from "@/db/client";
import { getCustomer } from "@/db/customers";
import { requirePage } from "@/lib/auth/session";
import { day } from "@/lib/dates";
import { PRIORITY_LABEL, TEAM_STATUS_LABEL } from "@/lib/tickets/rules";
import { blockCustomer, unblockCustomer } from "../actions";

export const metadata: Metadata = { title: "Customer", robots: { index: false } };

export default function CustomerPage({ params }: PageProps<"/team/customers/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Customer params={params} />
    </Suspense>
  );
}

async function Customer({ params }: Pick<PageProps<"/team/customers/[id]">, "params">) {
  const agent = await requirePage("customers");
  const customer = await getCustomer(getDb(), (await params).id, agent);
  if (!customer) notFound();
  const facts: [string, string][] = [
    ["Email", customer.email],
    ["Email confirmed", customer.emailVerified ? "Yes" : "No"],
    // Two-step sign-in is only offered to the team, so it means nothing for a customer.
    ...(customer.teamRole ? [["Two-step sign-in", customer.twoFactorEnabled ? "On" : "Off"] as [string, string]] : []),
    ["Joined", day(customer.createdAt)],
  ];
  return (
    <AdminPage
      title={customer.name || customer.email}
      crumbs={[{ href: "/team/customers", label: "Customers" }]}
      description={
        <span className="flex flex-wrap items-center gap-2">
          {customer.blockedAt ? <Badge tone="danger">Blocked since {day(customer.blockedAt)}</Badge> : <Badge tone="brand">Active</Badge>}
          {customer.teamRole && <Badge tone="brand">{customer.teamRole === "admin" ? "Team admin" : "Team agent"}</Badge>}
        </span>
      }
    >
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_26rem]">
        <Panel>
          <CardHeader title="Tickets" count={customer.history.length} />
          {customer.history.length === 0 && <p className="text-sm text-muted-foreground">No tickets yet.</p>}
          <ul className="divide-y divide-border">
            {customer.history.map((ticket) => (
              <li key={ticket.id}>
                <Link href={`/team/inbox/${ticket.id}`} className="-mx-3 flex items-center justify-between gap-3 rounded-field px-3 py-3 transition-colors duration-[120ms] hover:bg-tint">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{ticket.subject}</span>
                    <span className="block text-sm text-muted-foreground">#{ticket.id} · {day(ticket.createdAt)} · {PRIORITY_LABEL[ticket.priority]}</span>
                  </span>
                  <Badge>{TEAM_STATUS_LABEL[ticket.status]}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <div className="space-y-6">
          <Panel>
            <CardHeader title="Account" />
            <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
              {facts.map(([name, value]) => (
                <div key={name}>
                  <dt className="text-muted-foreground">{name}</dt>
                  <dd className="break-all font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel>
            <CardHeader title={customer.blockedAt ? "Blocked" : "Block"} />
            {agent.role !== "admin" ? (
              <p className="text-sm text-muted-foreground">Only admins can block or unblock a customer.</p>
            ) : customer.blockedAt ? (
              <>
                <p className="mb-4 text-sm text-muted-foreground">They cannot sign in. Unblocking lets them sign in again with their existing password, and brings their public tickets and replies back to the community page.</p>
                <ActionForm key="unblock" action={unblockCustomer} submit="Unblock customer" done="Unblocked.">
                  <input type="hidden" name="id" value={customer.id} />
                </ActionForm>
              </>
            ) : (
              <>
                <p className="mb-4 text-sm text-muted-foreground">Signs them out everywhere and stops them signing in. Their public tickets and replies leave the community page until you unblock them. Their tickets stay here, and they can still write to us through the contact form.</p>
                {/* Keyed, so "Unblocked." is never shown for a block. */}
                <ActionForm
                  key="block"
                  action={blockCustomer}
                  submit="Block customer"
                  danger
                  confirm={`Block ${customer.email}? They are signed out straight away and cannot sign in, and their public tickets and replies leave the community page, until you unblock them.`}
                >
                  <input type="hidden" name="id" value={customer.id} />
                </ActionForm>
              </>
            )}
          </Panel>
        </div>
      </div>
    </AdminPage>
  );
}
