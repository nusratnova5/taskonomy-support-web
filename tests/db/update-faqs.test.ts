import { asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { importContent } from "@/db/import";
import { auditLog, faqs } from "@/db/schema";
import { updateFaqs } from "@/db/update-faqs";
import { close, db, empty, setup } from "./helpers";

const guides = "## Getting started\n\n### Sign in\n\nText.\n";
const faq = (question: string, answer: string) => ({ topic: "people", question, answer });
const before = [faq("A?", "Old A."), faq("B?", "Old B."), faq("C?", "C.")];
const after = [faq("New?", "New."), faq("B?", "New B."), faq("A?", "New A."), faq("C?", "C.")];

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await importContent(db, guides, before);
});
afterAll(close);

const list = async () => (await db.select().from(faqs).orderBy(asc(faqs.position), asc(faqs.id))).map((row) => [row.question, row.answer]);

it("adds new questions, updates old answers and follows the new order", async () => {
  expect(await updateFaqs(db, before, after, { apply: true })).toEqual({ added: ["New?"], updated: ["B?", "A?"], kept: [], missing: [], current: ["C?"] });
  expect(await list()).toEqual([["New?", "New."], ["B?", "New B."], ["A?", "New A."], ["C?", "C."]]);
  expect(await db.select().from(auditLog)).toHaveLength(3);
});

it("saves nothing unless told to", async () => {
  expect(await updateFaqs(db, before, after)).toMatchObject({ added: ["New?"], updated: ["B?", "A?"] });
  expect(await list()).toEqual([["A?", "Old A."], ["B?", "Old B."], ["C?", "C."]]);
});

it("keeps what the team edited, and does not bring back what it deleted", async () => {
  await db.update(faqs).set({ answer: "Ours." }).where(eq(faqs.question, "A?"));
  await db.delete(faqs).where(eq(faqs.question, "B?"));
  expect(await updateFaqs(db, before, after, { apply: true })).toMatchObject({ kept: ["A?"], missing: ["B?"] });
  expect((await list()).find(([question]) => question === "A?")).toEqual(["A?", "Ours."]);
});

it("can be run twice", async () => {
  await updateFaqs(db, before, after, { apply: true });
  expect(await updateFaqs(db, before, after, { apply: true })).toMatchObject({ added: [], updated: [] });
  expect(await list()).toHaveLength(4);
});
