import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { deleteArticle, deleteTopic, saveArticle, saveFaq, saveTopic } from "@/db/content-admin";
import { articles, auditLog } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";
import { seed } from "./seed";

const actor = "agent@x.com";
beforeAll(setup);
beforeEach(empty);
afterAll(close);

it("makes the address from the title and records the change", async () => {
  const { topic } = await seed();
  const result = await saveArticle(db, actor, { topicId: topic.id, slug: "", title: "New guide!", body: "Text", status: "draft", position: 0 });
  expect(result).toHaveProperty("id");
  expect((await db.select().from(articles)).map((a) => a.slug)).toContain("new-guide");
  expect(await db.select().from(auditLog)).toMatchObject([{ actor, action: "create guide", target: "new-guide" }]);
});

it("explains a repeated address instead of failing", async () => {
  const { topic } = await seed();
  const result = await saveArticle(db, actor, { topicId: topic.id, slug: "biometric", title: "Again", body: "x", status: "draft", position: 0 });
  expect(result).toEqual({ error: "Another guide already has this address." });
  expect(await db.select().from(auditLog)).toHaveLength(0);
});

it("refuses an empty address", async () => {
  expect(await saveTopic(db, actor, { slug: "", title: "!!!", position: 0 })).toHaveProperty("error");
});

it("will not delete a topic that has content", async () => {
  const { topic, live, draft } = await seed();
  expect(await deleteTopic(db, actor, topic.id)).toHaveProperty("error");
  await deleteArticle(db, actor, live.id);
  await deleteArticle(db, actor, draft.id);
  expect(await deleteTopic(db, actor, topic.id)).toHaveProperty("error");
});

it("says so when the thing being edited is gone", async () => {
  const { topic } = await seed();
  expect(await saveFaq(db, actor, { id: 999, topicId: topic.id, question: "Q", answer: "A", status: "draft", position: 0 })).toHaveProperty("error");
});

it("does not let an older copy overwrite a newer one", async () => {
  const { topic, live } = await seed();
  const input = { id: live.id, topicId: topic.id, slug: "biometric", title: "A", body: "first", status: "published" as const, position: 0 };
  const version = live.updatedAt.toISOString();
  expect(await saveArticle(db, actor, { ...input, version })).toHaveProperty("id");
  expect(await saveArticle(db, actor, { ...input, body: "second", version })).toEqual({
    error: "Someone else saved this while you were editing. Copy your text, then reload the page.",
  });
});

it("can save a long title again", async () => {
  const { topic } = await seed();
  const input = { topicId: topic.id, title: "word ".repeat(40), body: "x", status: "draft" as const, position: 0 };
  await saveArticle(db, actor, { ...input, slug: "" });
  const slugs = (await db.select().from(articles)).map((a) => a.slug);
  expect(Math.max(...slugs.map((s) => s.length))).toBeLessThanOrEqual(100);
});
