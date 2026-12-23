import { Settings } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { AdminLoading, AdminPage } from "@/components/ui/admin-page";
import { Panel } from "@/components/ui/panel";
import { chip, iconButton, overline, pageTitle, quietField, sectionTitle } from "@/components/ui/styles";
import { field } from "@/components/form-styles";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const COLOURS = [
  ["background", "bg-background"],
  ["surface", "bg-surface"],
  ["muted", "bg-muted"],
  ["tint", "bg-tint"],
  ["brand", "bg-brand"],
  ["warning", "bg-warning"],
  ["danger", "bg-danger"],
  ["rail", "bg-rail"],
];
const CORNERS = [
  ["control · 8px", "rounded-control"],
  ["field · 12px", "rounded-field"],
  ["panel · 16px", "rounded-panel"],
  ["full", "rounded-full"],
];
const SPACES = [
  ["4px", "w-1"],
  ["8px", "w-2"],
  ["12px", "w-3"],
  ["16px", "w-4"],
  ["24px", "w-6"],
  ["32px", "w-8"],
  ["48px", "w-12"],
  ["64px", "w-16"],
];
const SIZES = ["text-2xs", "text-xs", "text-sm", "text-base", "text-heading", "text-xl"];

export default function DesignPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Design />
    </Suspense>
  );
}

/** Every shared piece in one place, to copy from and to check both themes. */
async function Design() {
  await requireAdmin();
  return (
    <AdminPage title="Design system" description="The colours, sizes, spaces and pieces every page is built from.">
      <div className="space-y-6">
        <Panel className="space-y-3">
          <h2 className={sectionTitle}>Colours</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {COLOURS.map(([name, colour]) => (
              <li key={name} className="text-xs">
                <div className={`h-12 rounded-field border border-border ${colour}`} />
                {name}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="space-y-3">
          <h2 className={sectionTitle}>Type</h2>
          <p className={pageTitle}>Page title</p>
          <p className={sectionTitle}>Section title</p>
          <p className={overline}>Panel label</p>
          {SIZES.map((size) => <p key={size} className={size}>{size.replace("text-", "")}: The quick brown fox</p>)}
        </Panel>

        <Panel className="space-y-3">
          <h2 className={sectionTitle}>Spacing</h2>
          <ul className="space-y-2 text-xs">
            {SPACES.map(([name, width]) => (
              <li key={name} className="flex items-center gap-3">
                <span className="w-8 text-right tabular-nums">{name}</span>
                <span className={`h-4 bg-brand ${width}`} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="space-y-3">
          <h2 className={sectionTitle}>Corners</h2>
          <ul className="flex flex-wrap gap-3 text-xs">
            {CORNERS.map(([name, corner]) => <li key={name} className={`bg-muted px-4 py-3 ${corner}`}>{name}</li>)}
          </ul>
        </Panel>

        <Panel className="space-y-3">
          <h2 className={sectionTitle}>Buttons</h2>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={buttonClass()}>Primary</button>
            <button type="button" className={buttonClass("secondary")}>Secondary</button>
            <button type="button" className={buttonClass("quiet")}>Quiet</button>
            <button type="button" className={buttonClass("primary", false, "sm")}>Small</button>
            <button type="button" aria-label="Settings" data-tip="Settings" className={iconButton}>
              <Settings aria-hidden className="size-4" />
            </button>
          </div>
        </Panel>

        <Panel className="space-y-3">
          <h2 className={sectionTitle}>Fields</h2>
          <label className="block">
            Form field
            <input className={field} placeholder="Placeholder…" />
          </label>
          <input className={quietField} aria-label="Quiet field" placeholder="Quiet field, for search…" />
        </Panel>

        <Panel className="space-y-3">
          <h2 className={sectionTitle}>Labels</h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className={chip()}>Chip</span>
            <span className={chip(true)}>Active chip</span>
            <Badge>Neutral</Badge>
            <Badge tone="brand">Brand</Badge>
            <Badge tone="warning">Warning</Badge>
            <Badge tone="danger">Danger</Badge>
            <Avatar name="Casey Customer" />
          </div>
        </Panel>
      </div>
    </AdminPage>
  );
}
