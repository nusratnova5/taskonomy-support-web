import { refresh } from "next/cache";
import { z } from "zod";
import { withoutNul } from "@/lib/text";
import { MAX_FILES, TOO_MANY_FILES } from "@/lib/tickets/rules";

/** `sent` changes on each success, which clears the form. */
export type FormState = { error?: string; sent?: number; message?: string };
export type FormAction = (state: FormState, data: FormData) => Promise<FormState>;

/** For the end of an action: shows the new data and clears the form. */
export function succeed(state: FormState): FormState {
  refresh();
  return { sent: (state.sent ?? 0) + 1 };
}

export const rowId = z.coerce.number().int().positive().max(2_147_483_647);
export const required = (max: number, name: string) =>
  z.string({ error: `Fill in the ${name}.` }).overwrite(withoutNul).trim().min(1, `Fill in the ${name}.`).max(max, `The ${name} is too long.`);
export const fileIds = z.array(z.uuid()).max(MAX_FILES, TOO_MANY_FILES);

/** For editors: the row being edited, left out for a new one. */
export const optionalId = z.preprocess((value) => value || undefined, rowId.optional());
/** The copy an edit started from. */
export const version = z.preprocess((value) => value || undefined, z.iso.datetime().optional());
/** An edit must say which copy it started from. */
export const versioned = (value: { id?: number; version?: string }) => !value.id || Boolean(value.version);
export const RELOAD = "Reload the page and try again.";

/** The reply being answered. Left out, or empty, for an answer to the question itself. */
export const parentId = z.preprocess((value) => value || null, rowId.nullable());

export const TOO_MANY = "Too many in a short time. Please try again later.";
