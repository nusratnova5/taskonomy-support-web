import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { agents } from "@/db/schema";
import { ann, ask, boss, people, ticket } from "./forum-seed";
import { close, db, empty, setup, join } from "./helpers";

const sent: { to: string; subject: string }[] = [];
const brief = () => sent.map(({ to, subject }) => ({ to, subject }));
// Runs the work at once, as the real one does after the response.
vi.mock("next/server", () => ({ after: (work: () => Promise<void>) => work() }));
vi.mock("@/lib/mail/send", () => ({ sendMail: async (mail: { to: string; subject: string }) => void sent.push(mail), canEmail: () => true }));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
const { tellAssignee, tellPreviousAssignee, tellTeam, tellCustomer } = await import("@/lib/mail/notify");
const { ticketInfo } = await import("@/db/forum-changes");

let id: number;
beforeAll(setup);
beforeEach(async () => {
  sent.length = 0;
  vi.unstubAllEnvs();
  await empty();
  await people();
  await db.insert(agents).values([{ email: boss.email, role: "admin" }, { email: "dee@x.com", role: "agent" }]);

  await join(boss.email, "dee@x.com");
  id = await ask("Export");
});
afterAll(close);

const tick = async () => (await ticketInfo(db, id))!;
const wait = () => new Promise((done) => setTimeout(done, 50));

it("tells the person a ticket was given to, but not the one who gave it to themselves", async () => {
  tellAssignee({ ...(await tick()), assignee: "dee@x.com" }, boss.email);
  tellAssignee({ ...(await tick()), assignee: boss.email }, boss.email);
  await wait();
  expect(sent.map((m) => m.to)).toEqual(["dee@x.com"]);
});

it("tells the one who had a ticket that it moved, unless they moved it", async () => {
  tellPreviousAssignee({ ...(await tick()), assignee: "dee@x.com" }, boss.email, "dee@x.com");
  tellPreviousAssignee({ ...(await tick()), assignee: "dee@x.com" }, "dee@x.com", "dee@x.com");
  tellPreviousAssignee({ ...(await tick()), assignee: "dee@x.com" }, null, "dee@x.com");
  await wait();
  expect(brief()).toEqual([{ to: boss.email, subject: `Ticket #${id} was reassigned: Export` }]);
});

it("sends a ticket nobody has to the support admin, and to the team when none is set", async () => {
  vi.stubEnv("SUPPORT_ADMIN_EMAIL", "support@taskonomy.app");
  tellTeam("customerSolved", await tick());
  await wait();
  expect(sent.map((m) => m.to)).toEqual(["support@taskonomy.app"]);
  sent.length = 0;
  vi.stubEnv("SUPPORT_ADMIN_EMAIL", "");
  tellTeam("customerSolved", await tick());
  await wait();
  expect(sent.map((m) => m.to).sort()).toEqual([boss.email, "dee@x.com"]);
});

it("tells the customer about a reopened or closed ticket", async () => {
  tellCustomer("reopened", await tick());
  tellCustomer("closed", await tick());
  await wait();
  expect(brief()).toEqual([
    { to: ann.email, subject: `Your request #${id} was reopened` },
    { to: ann.email, subject: `Your request #${id} was closed` },
  ]);
  expect((await ticket(id)).status).toBe("open");
});
