import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { importContent } from "@/db/import";
import { articles, auditLog } from "@/db/schema";
import { updateGuides } from "@/db/update-guides";
import { close, db, empty, setup } from "./helpers";

const file = (signIn: string, projects: string, loans: string) => `## Getting started

### Sign in

<!-- id: sign-in -->

${signIn}

## Projects & tasks

### Projects

<!-- id: projects -->

${projects}

## People ops

### Loans

<!-- id: loans -->

${loans}
`;
const before = file("Old sign in.", "Old projects.", "Old loans.");
const after = file("New sign in.\n\n#### Steps\n\n1. Go.", "New projects.", "New loans.").replace("### Sign in", "### Sign in and out");

const find = async (slug: string) => (await db.select().from(articles).where(eq(articles.slug, slug)))[0];

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await importContent(db, before, [{ topic: "people", question: "Q?", answer: "A." }]);
});
afterAll(close);

it("saves the new title and text of guides nobody has edited", async () => {
  const old = await find("sign-in");
  const result = await updateGuides(db, before, after, { apply: true });
  expect(result).toEqual({ updated: ["sign-in", "projects", "loans"], kept: [], missing: [], current: [] });
  const row = await find("sign-in");
  expect(row).toMatchObject({ title: "Sign in and out", body: "New sign in.\n\n## Steps\n\n1. Go.", topicId: old.topicId, position: old.position });
  expect(row.updatedAt.getTime()).toBeGreaterThan(old.updatedAt.getTime());
  const log = await db.select().from(auditLog);
  expect(log.map((l) => [l.actor, l.action, l.target])).toContainEqual(["content:update", "update guide", "sign-in"]);
});

it("changes nothing until it is told to apply", async () => {
  expect((await updateGuides(db, before, after)).updated).toEqual(["sign-in", "projects", "loans"]);
  expect((await find("sign-in")).body).toBe("Old sign in.");
  expect(await db.$count(auditLog)).toBe(0);
});

it("keeps the team's edits to a text or a title", async () => {
  await db.update(articles).set({ body: "Ours." }).where(eq(articles.slug, "sign-in"));
  await db.update(articles).set({ title: "Our projects" }).where(eq(articles.slug, "projects"));
  const result = await updateGuides(db, before, after, { apply: true });
  expect(result).toMatchObject({ updated: ["loans"], kept: ["sign-in", "projects"] });
  expect((await find("sign-in")).body).toBe("Ours.");
  expect(await find("projects")).toMatchObject({ title: "Our projects", body: "Old projects." });
});

it("does not bring back what the team deleted or renamed", async () => {
  await db.delete(articles).where(eq(articles.slug, "projects"));
  await db.update(articles).set({ slug: "signing-in" }).where(eq(articles.slug, "sign-in"));
  const result = await updateGuides(db, before, after, { apply: true });
  expect(result).toMatchObject({ updated: ["loans"], missing: ["sign-in", "projects"] });
  expect(await db.$count(articles)).toBe(2);
});

it("leaves drafts as drafts and published guides published", async () => {
  await db.update(articles).set({ status: "draft" }).where(eq(articles.slug, "loans"));
  await updateGuides(db, before, after, { apply: true });
  expect((await find("loans")).status).toBe("draft");
  expect((await find("projects")).status).toBe("published");
});

it("does nothing the second time", async () => {
  await updateGuides(db, before, after, { apply: true });
  const again = await updateGuides(db, before, after, { apply: true });
  expect(again).toEqual({ updated: [], kept: [], missing: [], current: ["sign-in", "projects", "loans"] });
});
