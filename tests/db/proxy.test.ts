import { NextRequest } from "next/server";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { articles, tickets, topics, users } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";

vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
const { proxy } = await import("@/proxy");

let open = 0;
let hidden = 0;
beforeAll(async () => {
  await setup();
  await empty();
  const [topic] = await db.insert(topics).values({ slug: "start", title: "Start" }).returning();
  await db.insert(articles).values([
    { topicId: topic.id, slug: "first", title: "First", body: "B", status: "published" },
    { topicId: topic.id, slug: "draft", title: "Draft", body: "B", status: "draft" },
  ]);
  const [ann] = await db.insert(users).values({ email: "ann@x.com" }).returning();
  const ask = (visibility: "public" | "private") =>
    db.insert(tickets).values({ requesterId: ann.id, requesterEmail: "ann@x.com", subject: "S", visibility }).returning().then(([row]) => row.id);
  open = await ask("public");
  hidden = await ask("private");
});
afterAll(close);

/** Next shows its 404 page for an address without a page, so a missing page is sent there. */
const missing = async (path: string, init?: ConstructorParameters<typeof NextRequest>[1]) =>
  (await proxy(new NextRequest(`http://localhost:3000${path}`, init))).headers.get("x-middleware-rewrite") !== null;

it("lets published guides and public tickets through", async () => {
  for (const path of ["/", "/docs", "/docs/start", "/docs/start/first", "/community", `/community/${open}`]) expect([path, await missing(path)]).toEqual([path, false]);
});
it("answers 404 for what does not exist, and the same for what is not public", async () => {
  for (const path of ["/docs/nope", "/docs/start/nope", "/docs/start/draft", "/docs/a%00b", "/community/999999", "/community/abc", `/community/${hidden}`]) expect([path, await missing(path)]).toEqual([path, true]);
});
it("leaves form posts and moves within the site to the page", async () => {
  expect(await missing("/community/999999", { method: "POST" })).toBe(false);
  expect(await missing("/community/999999", { headers: { "sec-fetch-dest": "empty" } })).toBe(false);
});
it("tells the page its own address, whatever the visitor claims", async () => {
  const response = await proxy(new NextRequest("http://localhost:3000/team/customers?q=ann", { headers: { "x-path": "/elsewhere" } }));
  expect(response.headers.get("x-middleware-request-x-path")).toBe("/team/customers?q=ann");
});
