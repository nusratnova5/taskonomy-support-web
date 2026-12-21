import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { field } from "@/components/form-styles";
import { getDb } from "@/db/client";
import { statusOverview } from "@/db/updates";
import { requireAgent } from "@/lib/auth/session";
import { COMPONENT_LABEL, COMPONENT_STATES, INCIDENT_LABEL, INCIDENT_STATES } from "@/lib/status/states";
import { DeleteForm } from "../content/forms";
import { addComponent, changeComponent, openIncident, postUpdate, removeComponent, removeIncident } from "../updates-actions";

export const metadata: Metadata = { title: "Status (team)", robots: { index: false } };

export default function StatusAdminPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Manage />
    </Suspense>
  );
}

const StateSelect = ({ value }: { value?: string }) => (
  <label className="block">
    Stage
    <select name="state" defaultValue={value ?? "investigating"} className={field}>
      {INCIDENT_STATES.map((s) => <option key={s} value={s}>{INCIDENT_LABEL[s]}</option>)}
    </select>
  </label>
);

async function Manage() {
  await requireAgent();
  const { components, active, past } = await statusOverview(getDb());
  return (
    <section className="mx-auto max-w-2xl">
      <Link href="/admin" className="text-sm underline">All tickets</Link>
      <h1 className="mt-2 text-2xl font-bold">Status</h1>
      <p className="text-muted-foreground">Changes show on the public page at once.</p>

      <h2 className="mt-6 text-lg font-semibold">Parts</h2>
      <ul className="divide-y divide-border">
        {components.map((component) => (
          <li key={component.id} className="flex flex-wrap items-center gap-3 py-3">
            <span className="mr-auto">{component.name}</span>
            <form action={changeComponent} key={component.state} className="flex gap-2">
              <input type="hidden" name="id" value={component.id} />
              <select name="state" defaultValue={component.state} aria-label={`State of ${component.name}`} className="rounded-md border border-input bg-card px-2 py-1">
                {COMPONENT_STATES.map((s) => <option key={s} value={s}>{COMPONENT_LABEL[s]}</option>)}
              </select>
              <button type="submit" className="rounded-md border border-border px-3 py-1">
                Set <span className="sr-only">{component.name}</span>
              </button>
            </form>
            <form action={removeComponent}>
              <input type="hidden" name="id" value={component.id} />
              <button type="submit" className="text-sm text-danger underline">
                Remove <span className="sr-only">{component.name}</span>
              </button>
            </form>
          </li>
        ))}
      </ul>
      <ActionForm action={addComponent} submit="Add part" done="Added.">
        <label className="block">
          New part
          <input name="name" required maxLength={100} className={field} />
        </label>
      </ActionForm>

      <h2 className="mt-10 mb-2 text-lg font-semibold">New incident</h2>
      <ActionForm action={openIncident} submit="Publish incident" done="Published.">
        <label className="block">
          Title
          <input name="title" required maxLength={200} className={field} />
        </label>
        <StateSelect />
        <label className="block">
          What customers should know
          <textarea name="body" required rows={3} maxLength={5000} className={field} />
        </label>
      </ActionForm>

      <h2 className="mt-10 text-lg font-semibold">Incidents</h2>
      {[...active, ...past].map((incident) => (
        <article key={incident.id} className="mt-4 rounded-lg border border-border p-4">
          <h3 className="font-medium">{incident.title}</h3>
          <p className="mb-3 text-sm text-muted-foreground">
            {INCIDENT_LABEL[incident.updates[0]?.state ?? "investigating"]}: {incident.updates[0]?.body}
          </p>
          <ActionForm action={postUpdate} submit="Post update" done="Posted." fieldsKey={incident.updates[0]?.state}>
            <input type="hidden" name="id" value={incident.id} />
            <StateSelect value={incident.updates[0]?.state} />
            <label className="block">
              Update
              <textarea name="body" required rows={2} maxLength={5000} className={field} />
            </label>
          </ActionForm>
          <DeleteForm action={removeIncident} id={incident.id} />
        </article>
      ))}
    </section>
  );
}
