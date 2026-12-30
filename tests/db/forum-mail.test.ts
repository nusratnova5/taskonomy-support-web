import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import * as team from "@/db/agent-tickets";
import type { Saved } from "@/db/conversation";
import { makePrivate, replyAsMember } from "@/db/forum-changes";
import { agents, tickets, users } from "@/db/schema";
import * as mine from "@/db/tickets";
import { ann, ask, block, bob, boss, cat, people, removed } from "./forum-seed";
import { close, db, empty, setup, join } from "./helpers";

vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
const { replyMails } = await import("@/lib/mail/notify");

let id: number;
beforeAll(setup);
beforeEach(async () => {
  await empty();
  await people();
  await db.insert(agents).values([{ email: boss.email, role: "admin" }, { email: "dee@x.com", role: "agent", scope: "assigned" }]);

  await join(boss.email, "dee@x.com");
  id = await ask("Export");
});
afterAll(close);

const member = async (who: typeof bob, parent: number | null = null) => (await replyAsMember(db, who, id, "BODYTEXT", parent))!;
const agent = async (parent: number | null = null) => (await team.agentReply(db, boss, id, "BODYTEXT", [], boss.id, parent))!;
const asker = async (parent: number | null = null) => (await mine.replyAsCustomer(db, ann, id, "BODYTEXT", [], parent))!;
const sent = async (saved: Saved, by: "customer" | "member" | "agent") => (await replyMails(db, saved, by)).map((m) => [m.to, m.subject.replace(/[:#].*/, "").trim()]).sort();

const TEAM = [boss.email, "Another customer replied on"];
const ASKER = [ann.email, "New reply on your request"];
const comment = (who: typeof bob) => [who.email, "New reply to your comment on"];

it("another customer's reply reaches the asker, the team and whoever it answers", async () => {
  const first = await member(bob);
  expect(await sent(first, "member")).toEqual([ASKER, TEAM]);
  expect(await sent(await member(cat, first.messageId), "member")).toEqual([ASKER, comment(bob), TEAM]);
});

it("a team reply reaches the asker and whoever it answers", async () => {
  expect(await sent(await agent(), "agent")).toEqual([ASKER]);
  expect(await sent(await agent((await member(bob)).messageId), "agent")).toEqual([ASKER, comment(bob)]);
});

it("the asker's reply reaches the team and whoever it answers, never the asker", async () => {
  expect(await sent(await asker(), "customer")).toEqual([[boss.email, "Customer replied on"]]);
  expect(await sent(await asker((await member(bob)).messageId), "customer")).toEqual([comment(bob), [boss.email, "Customer replied on"]].sort());
});

it("nobody hears about their own reply, or twice about one", async () => {
  const bobs = await member(bob);
  expect(await sent(await member(bob, bobs.messageId), "member")).toEqual([ASKER, TEAM]);
  const anns = await asker();
  expect(await sent(await member(cat, anns.messageId), "member")).toEqual([ASKER, TEAM]);
});

it("tells the assigned agent only", async () => {
  await db.update(tickets).set({ assignee: "dee@x.com" }).where(eq(tickets.id, id));
  expect(await sent(await member(bob), "member")).toEqual([ASKER, ["dee@x.com", TEAM[1]]]);
});

it("stops writing to other customers once the ticket is private, their reply is gone or they are blocked", async () => {
  const bobs = await member(bob);
  const answer = await agent(bobs.messageId);
  expect(await sent(answer, "agent")).toContainEqual(comment(bob));
  await block(bob.id);
  expect(await sent(answer, "agent")).toEqual([ASKER]);
  await block(bob.id, null);
  await removed(bobs.messageId);
  expect(await sent(answer, "agent")).toEqual([ASKER]);
  const cats = await member(cat);
  const second = await agent(cats.messageId);
  await makePrivate(db, { userId: ann.id, email: ann.email }, id);
  expect(await sent(second, "agent")).toEqual([ASKER]);
});

it("never quotes a message, and gives a visitor a working private link", async () => {
  const mails = await replyMails(db, await member(bob), "member");
  expect(JSON.stringify(mails)).not.toContain("BODYTEXT");
  const guest = await mine.createGuestTicket(db, { name: "V", email: "v@x.com", body: "B" });
  const saved = (await team.agentReply(db, boss, guest.id, "BODYTEXT", [], boss.id))!;
  const [mail] = await replyMails(db, saved, "agent");
  const token = /\/request\/([\w-]+)\?/.exec(mail.text)![1];
  expect(await mine.getGuestTicket(db, token)).toMatchObject({ id: guest.id });
});

it("writes once, and never to the author, when someone on the team is the one who asked", async () => {
  await db.update(users).set({ id: boss.id, name: boss.name }).where(eq(users.email, boss.email));
  id = await ask("Mine", "public", boss);
  const own = [boss.email, "New reply on your request"];
  expect(await sent(await member(bob), "member")).toEqual([own]);
  expect(await sent(await agent(), "agent")).toEqual([]);
  const followUp = (await mine.replyAsCustomer(db, boss, id, "BODYTEXT", []))!;
  expect(await sent(followUp, "customer")).toEqual([]);
});

it("puts the words of a team reply in the customer's email and of a customer's reply in the team's, but never another customer's", async () => {
  const text = async (saved: Saved, by: "customer" | "member" | "agent") => (await replyMails(db, saved, by)).map((m) => [m.to, m.text.includes("BODYTEXT")]).sort();
  expect(await text(await agent(), "agent")).toEqual([[ann.email, true]]);
  expect(await text(await asker(), "customer")).toEqual([[boss.email, true]]);
  expect(await text(await member(bob), "member")).toEqual([[ann.email, false], [boss.email, false]].sort());
});
