import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { agents } from "@/db/schema";
import * as mine from "@/db/tickets";
import { close, db, empty, setup } from "./helpers";

let user: { email: string } | null = null;
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
vi.mock("@/lib/auth/session", () => ({ getSessionUser: async () => user }));
const { GET } = await import("@/app/api/team/unread/route");

const ask = async (email: string | null) => {
  user = email ? { email } : null;
  const response = await GET();
  return [response.status, (await response.json()).unread];
};

beforeAll(async () => {
  await setup();
  await empty();
  await db.insert(agents).values([{ email: "me@x.com", role: "admin" }, { email: "own@x.com", role: "agent", scope: "assigned" }]);
  const ann = { id: "11111111-1111-4111-8111-111111111111", email: "ann@x.com", name: "Ann" };
  await mine.createTicket(db, ann, { topicId: null, subject: "S", body: "B", priority: "normal", attachments: [] });
});
afterAll(close);

it("counts for the team only, each for what they may open", async () => {
  expect(await ask("me@x.com")).toEqual([200, 1]);
  expect(await ask("own@x.com")).toEqual([200, 0]);
  expect(await ask("ann@x.com")).toEqual([401, undefined]);
  expect(await ask(null)).toEqual([401, undefined]);
});
