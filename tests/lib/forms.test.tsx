import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { Select } from "@/components/ui/select";

vi.mock("next/navigation", () => ({ useRouter: () => ({ bfcacheId: "1" }) }));
vi.mock("@/lib/auth/client", () => ({ authClient: {} }));
const { ActionForm } = await import("@/components/action-form");
const { EditorForm } = await import("@/app/team/content/forms");
const { PasswordForm } = await import("@/app/account/forms");

const css = readFileSync("src/app/globals.css", "utf8");

it("marks a custom list so its label looks like the others", () => {
  expect(renderToStaticMarkup(<Select name="topicId" options={[]} />)).toMatch(/^<div [^>]*data-select/);
  // The label's own size, and the size of the control inside it.
  expect(css).toMatch(/label:has\(> :is\([^{]*\[data-select\][^{]*\{\s*font-size: 0\.875rem/);
  expect(css).toMatch(/label > :is\([^{]*\[data-select\][^{]*\{[^}]*font-size: 1rem/);
});

it("leaves no gap for an empty status line, and keeps it in the page", () => {
  const emptyLine = /<p (?=[^>]*role="status")(?=[^>]*class="empty:m-0")[^>]*><\/p>/;
  expect(renderToStaticMarkup(<ActionForm action={async () => ({})} submit="Save">{null}</ActionForm>)).toMatch(emptyLine);
  expect(renderToStaticMarkup(<EditorForm action={async () => null}>{null}</EditorForm>)).toMatch(emptyLine);
  expect(renderToStaticMarkup(<PasswordForm />)).toMatch(emptyLine);
});
