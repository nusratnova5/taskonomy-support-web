import { z } from "zod";

/** `sent` changes on each success, which clears the form. */
export type FormState = { error?: string; sent?: number; message?: string };

export const rowId = z.coerce.number().int().positive().max(2_147_483_647);
export const required = (max: number, name: string) =>
  z.string({ error: `Fill in the ${name}.` }).trim().min(1, `Fill in the ${name}.`).max(max, `The ${name} is too long.`);
export const fileIds = z.array(z.uuid()).max(5, "Attach up to 5 files.");

/** The reply being answered. Left out, or empty, for an answer to the question itself. */
export const parentId = z.preprocess((value) => value || null, rowId.nullable());

export const HOUR = 60 * 60 * 1000;
export const TOO_MANY = "Too many in a short time. Please try again later.";
