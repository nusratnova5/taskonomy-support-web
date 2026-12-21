import { readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { importContent } from "@/db/import";
import { articles } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";

const guides = readFileSync("content/guides.md", "utf8");
const faqs = JSON.parse(readFileSync("content/faqs.json", "utf8"));

beforeAll(setup);
beforeEach(empty);
afterAll(close);

it("imports once and never overwrites the team's edits", async () => {
  const first = await importContent(db, guides, faqs);
  expect(first).toEqual({ guides: 34, faqs: 14 });
  await db.update(articles).set({ title: "Edited" }).where(eq(articles.slug, "sign-in"));
  expect(await importContent(db, guides, faqs)).toEqual({ guides: 0, faqs: 0 });
  const [row] = await db.select().from(articles).where(eq(articles.slug, "sign-in"));
  expect(row.title).toBe("Edited");
});

it("keeps guides that need checking as drafts", async () => {
  await importContent(db, guides, faqs);
  const drafts = await db.select().from(articles).where(eq(articles.status, "draft"));
  expect(drafts.map((d) => d.slug).sort()).toEqual(["loans", "modules-unavailable", "payslips", "plans-billing"]);
});

it("never brings back what the team deleted or renamed", async () => {
  await importContent(db, guides, faqs);
  await db.delete(articles).where(eq(articles.slug, "projects"));
  await db.update(articles).set({ slug: "signing-in" }).where(eq(articles.slug, "sign-in"));
  expect(await importContent(db, guides, faqs)).toEqual({ guides: 0, faqs: 0 });
});
