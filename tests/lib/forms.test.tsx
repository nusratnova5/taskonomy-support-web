import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { ConfirmForm } from "@/components/confirm-form";
import { Select } from "@/components/ui/select";

vi.mock("next/navigation", () => ({ useRouter: () => ({ bfcacheId: "1" }), unstable_rethrow: (error: Error) => { if (error.message === "redirect") throw error; } }));
vi.mock("@/lib/auth/client", () => ({ authClient: {} }));
const { ActionForm } = await import("@/components/action-form");
const { DeleteForm, EditorForm } = await import("@/app/team/content/forms");
const { PasswordForm } = await import("@/app/account/forms");
const { Composer } = await import("@/components/composer");
const { keepingText } = await import("@/components/use-form-action");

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
  expect(renderToStaticMarkup(<EditorForm action={async () => ({})}>{null}</EditorForm>)).toMatch(emptyLine);
  expect(renderToStaticMarkup(<PasswordForm />)).toMatch(emptyLine);
});

it("says what was just done on the page it leads to", () => {
  const status = (saved?: boolean | string) => renderToStaticMarkup(<ActionForm action={async () => ({})} submit="Save" saved={saved}>{null}</ActionForm>).match(/role="status"[^>]*>([^<]*)</)?.[1];
  expect([status(), status(true), status("Merged.")]).toEqual(["", "Saved.", "Merged."]);
});

it("holds a form sent before the page is ready, so its text never lands in the address", () => {
  const held = /<form [^>]*action="javascript:throw/;
  expect(renderToStaticMarkup(<ActionForm action={async () => ({})} submit="Send">{null}</ActionForm>)).toMatch(held);
  expect(renderToStaticMarkup(<EditorForm action={async () => ({})}>{null}</EditorForm>)).toMatch(held);
  expect(renderToStaticMarkup(<Composer action={async () => ({})} hidden={{}} label="" placeholder="" send="Send" />)).toMatch(held);
});

it("holds a form that asks first when it is sent before the page is ready", () => {
  expect(renderToStaticMarkup(<ConfirmForm action={async () => {}} question="Sure?">{null}</ConfirmForm>)).toMatch(/<form [^>]*action="javascript:throw/);
  expect(renderToStaticMarkup(<DeleteForm action={async () => {}} id={1} />)).toMatch(/<form [^>]*action="javascript:throw/);
});

it("keeps what was typed when sending fails", async () => {
  const data = new FormData();
  const send = (action: () => Promise<{ error?: string; sent?: number }>) => keepingText(action)({ sent: 2 }, data);
  // The form empties when `sent` changes.
  expect(await send(async () => { throw new TypeError("Failed to fetch"); })).toEqual({ error: expect.stringContaining("Could not send"), sent: 2 });
  expect(await send(async () => ({ error: "Too long." }))).toEqual({ error: "Too long.", sent: 2 });
  expect(await send(async () => ({ sent: 3 }))).toEqual({ sent: 3 });
  await expect(send(async () => { throw new Error("redirect"); })).rejects.toThrow("redirect");
});
