import { sectionTitle } from "@/components/ui/styles";
import { CircleCheck, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { when } from "@/components/conversation";
import { StatusBadge } from "@/components/status-badge";
import { PageHeader } from "@/components/ui/page-header";
import { Panel } from "@/components/ui/panel";
import { status } from "@/lib/content/cached";
import { headline, INCIDENT_LABEL } from "@/lib/status/states";

export const metadata: Metadata = { title: "Status", description: "Whether Taskonomy is working." };

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

export default async function StatusPage() {
  await connection();
  const { components, overall, active, past } = await status();
  const list = (title: string, incidents: typeof active) => (
    <div className="mt-12">
      <h2 className={sectionTitle}>{title}</h2>
      {incidents.map((incident) => (
        <article key={incident.id} className="mt-5">
          <h3 className="font-medium break-words">{incident.title}</h3>
          <ol className="mt-3 space-y-4 border-l border-border pl-5">
            {incident.updates.map((update) => (
              <li key={update.id} className="relative before:absolute before:top-1.5 before:-left-[1.4375rem] before:size-[0.3125rem] before:rounded-full before:bg-muted-foreground">
                <p className="text-sm text-muted-foreground">
                  {INCIDENT_LABEL[update.state]}, {when(update.createdAt)}
                </p>
                <p className="break-words whitespace-pre-wrap">{update.body}</p>
              </li>
            ))}
          </ol>
        </article>
      ))}
    </div>
  );
  const known = components.length > 0 || active.length > 0;
  const fine = overall === "operational" && active.length === 0;
  const Icon = fine ? CircleCheck : TriangleAlert;
  return (
    <section className="mx-auto max-w-2xl">
      <PageHeader title="Status" />
      {known ? (
        <Panel className="flex items-center gap-4">
          <Icon aria-hidden className={`size-9 shrink-0 ${fine ? "text-brand" : overall === "down" ? "text-danger" : "text-warning"}`} />
          <p className="text-xl font-semibold text-balance">{headline(overall, active.length)}</p>
        </Panel>
      ) : (
        <p className="text-muted-foreground">No status information yet.</p>
      )}
      {components.length > 0 && (
        <>
          <ul className="mt-4 divide-y divide-border border-b border-border">
            {components.map((component) => (
              <li key={component.id} className="flex justify-between gap-3 py-4">
                <span className="min-w-0 break-words">{component.name}</span>
                <StatusBadge state={component.state} />
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-muted-foreground">Updated by the Taskonomy team.</p>
        </>
      )}
      {active.length > 0 && list("Current incidents", active)}
      {past.length > 0 && list("Past 90 days", past)}
    </section>
  );
}
