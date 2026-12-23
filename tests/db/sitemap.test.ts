import { afterAll, beforeAll, expect, it, vi } from "vitest";
import * as team from "@/db/agent-tickets";
import * as mine from "@/db/tickets";
import { agents, users } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/content/cached", () => ({ paths: async () => ["/docs/a"] }));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
const { default: sitemap } = await import("@/app/sitemap");

const ann = { id: "11111111-1111-4111-8111-111111111111", email: "ann@x.com", name: "Ann" };

beforeAll(async () => {
  await setup();
  await empty();
});
afterAll(close);

it("lists the forum and answered public tickets, never a private one", async () => {
  await db.insert(users).values(ann);
  await db.insert(agents).values({ email: "me@x.com", role: "admin" });
  const me = { email: "me@x.com", name: "Me", scope: "all" as const };
  const make = async (visibility: "public" | "private") =>
    (await mine.createTicket(db, ann, { topicId: null, subject: "S", body: "B", priority: "normal", attachments: [], visibility })).id;
  const open = await make("public");
  const hidden = await make("private");
  const waiting = await make("public");
  for (const id of [open, hidden]) await team.agentReply(db, me, id, "Answer", []);
  const paths = (await sitemap()).map((entry) => new URL(entry.url).pathname);
  expect(paths).toEqual(expect.arrayContaining(["/", "/docs", "/docs/a", "/contact", "/community", `/community/${open}`]));
  expect(paths.filter((path) => path.startsWith("/community/"))).toEqual([`/community/${open}`]);
  expect(paths.some((path) => path.endsWith(`/${hidden}`) || path.endsWith(`/${waiting}`))).toBe(false);
});
