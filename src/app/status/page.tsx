import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { when } from "@/components/conversation";
import { StatusBadge } from "@/components/status-badge";
import { status } from "@/lib/content/cached";
import { headline, INCIDENT_LABEL } from "@/lib/status/states";

export const metadata: Metadata = { title: "Status", description: "Whether Taskonomy is working." };

export default function StatusPage() {
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Status</h1>
      <Suspense fallback={<p className="mt-2">Loading…</p>}>
        <Current />
      </Suspense>
    </section>
  );
}

async function Current() {
  await connection();
  const { components, overall, active, past } = await status();
  const list = (title: string, incidents: typeof active) => (
    <div className="mt-10">
      <h2 className="text-lg font-semibold">{title}</h2>
      {incidents.map((incident) => (
        <article key={incident.id} className="mt-4 rounded-lg border border-border p-4">
          <h3 className="font-medium">{incident.title}</h3>
          <ol className="mt-2 space-y-2">
            {incident.updates.map((update) => (
              <li key={update.id}>
                <p className="text-sm text-muted-foreground">
                  {INCIDENT_LABEL[update.state]} · {when(update.createdAt)}
                </p>
                <p className="break-words whitespace-pre-wrap">{update.body}</p>
              </li>
            ))}
          </ol>
        </article>
      ))}
    </div>
  );
  return (
    <>
      {components.length === 0 && active.length === 0 ? (
        <p className="mt-4 text-muted-foreground">No status information yet.</p>
      ) : (
        <p className="mt-2 text-lg">{headline(overall, active.length)}</p>
      )}
      {components.length > 0 && (
        <>
          <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
            {components.map((component) => (
              <li key={component.id} className="flex justify-between gap-3 p-4">
                {component.name}
                <StatusBadge state={component.state} />
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-muted-foreground">Updated by the Taskonomy team.</p>
        </>
      )}
      {active.length > 0 && list("Current incidents", active)}
      {past.length > 0 && list("Past 90 days", past)}
    </>
  );
}
