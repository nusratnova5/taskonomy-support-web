import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { addTag, cleanTag, deleteTag, listTags, removeTag, renameTag, tagsFor } from "@/db/tags";
import { auditLog, tickets } from "@/db/schema";
import * as mine from "@/db/tickets";
import { close, db, empty, setup } from "./helpers";

const ann = { id: "11111111-1111-4111-8111-111111111111", email: "ann@x.com", name: "Ann" };
const ticket = async () => (await mine.createTicket(db, ann, { topicId: null, subject: "S", body: "B", priority: "normal", attachments: [] })).id;

beforeAll(setup);
beforeEach(empty);
afterAll(close);

it("tidies names and refuses empty or long ones", () => {
  expect(cleanTag("  Billing   issue ")).toBe("Billing issue");
  expect(cleanTag("   ")).toBeNull();
  expect(cleanTag("a".repeat(30))).toHaveLength(30);
  expect(cleanTag("a".repeat(31))).toBeNull();
  expect(cleanTag("a\0b")).toBe("ab");
});

it("treats different capitals and spaces as one tag, linked once", async () => {
  const id = await ticket();
  const first = await addTag(db, "a@x.com", [id], "billing");
  expect(first!.added).toBe(1);
  expect(await addTag(db, "a@x.com", [id], "  Billing ")).toMatchObject({ id: first!.id, added: 0 });
  expect(await listTags(db)).toEqual([{ id: first!.id, name: "billing", uses: 1 }]);
  expect((await tagsFor(db, [id])).get(id)).toEqual([{ id: first!.id, name: "billing" }]);
});

it("skips tickets that are gone", async () => {
  const id = await ticket();
  await addTag(db, "a@x.com", [id, 999], "x");
  expect((await listTags(db))[0].uses).toBe(1);
});

it("removes a tag from a ticket, and records both changes", async () => {
  const id = await ticket();
  const tag = await addTag(db, "a@x.com", [id], "x");
  await removeTag(db, "a@x.com", [id], tag!.id);
  expect((await tagsFor(db, [id])).get(id)).toBeUndefined();
  expect((await db.select().from(auditLog)).map((r) => [r.action, r.target])).toEqual([["ticket: tag x", String(id)], ["ticket: untag x", String(id)]]);
});

it("deletes a tag without deleting tickets", async () => {
  const id = await ticket();
  const tag = await addTag(db, "a@x.com", [id], "x");
  await deleteTag(db, "a@x.com", tag!.id);
  expect(await listTags(db)).toEqual([]);
  expect(await db.select().from(tickets)).toHaveLength(1);
});

it("will not rename onto another tag", async () => {
  const id = await ticket();
  await addTag(db, "a@x.com", [id], "one");
  const two = await addTag(db, "a@x.com", [id], "two");
  expect(await renameTag(db, "a@x.com", two!.id, "ONE")).toBe(false);
  expect(await renameTag(db, "a@x.com", two!.id, " ")).toBe(false);
  expect(await renameTag(db, "a@x.com", two!.id, "Three")).toBe(true);
  expect((await listTags(db)).map((t) => t.name)).toEqual(["one", "Three"]);
});
