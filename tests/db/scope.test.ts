import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import * as team from "@/db/agent-tickets";
import { getAgent } from "@/db/agents";
import { fileFor } from "@/db/attachments";
import { customerTickets, listInbox, viewCounts } from "@/db/inbox";
import { agents, attachments, ticketMessages, tickets } from "@/db/schema";
import { saveMember } from "@/db/team";
import { addTag, removeTag } from "@/db/tags";
import * as mine from "@/db/tickets";
import { parseInbox, VIEWS } from "@/lib/tickets/inbox";
import { eq } from "drizzle-orm";
import { close, db, empty, setup } from "./helpers";

const ann = { id: "11111111-1111-4111-8111-111111111111", email: "ann@x.com", name: "Ann" };
const full = { email: "boss@x.com", scope: "all" as const };
const dee = { email: "dee@x.com", scope: "assigned" as const, name: "Dee" };
let mineId: number;
let theirs: number;
let unassigned: number;

const make = async (subject: string) =>
  (await mine.createTicket(db, ann, { topicId: null, subject, body: "Body", priority: "normal", attachments: [] })).id;
const subjects = async (who: typeof full | typeof dee, params = {}) =>
  (await listInbox(db, { ...parseInbox({}), view: "all", ...params }, who)).rows.map((r) => r.subject).sort();

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await db.insert(agents).values([{ email: full.email, role: "admin" }, { email: dee.email, role: "agent", scope: "assigned" }]);
  mineId = await make("dees");
  theirs = await make("bosss");
  unassigned = await make("nobodys");
  await db.update(tickets).set({ assignee: dee.email }).where(eq(tickets.id, mineId));
  await db.update(tickets).set({ assignee: full.email }).where(eq(tickets.id, theirs));
});
afterAll(close);

it("lists only assigned tickets, whatever view, filter or search is asked for", async () => {
  expect(await subjects(full)).toEqual(["bosss", "dees", "nobodys"]);
  expect(await subjects(dee)).toEqual(["dees"]);
  expect(await subjects(dee, { view: "unassigned" })).toEqual([]);
  expect(await subjects(dee, { assignee: full.email })).toEqual([]);
  expect(await subjects(dee, { q: "bosss" })).toEqual([]);
  expect(await subjects(dee, { q: "Body" })).toEqual(["dees"]);
});

it("counts only what the agent can open", async () => {
  const counts = await viewCounts(db, dee);
  expect(counts.all).toBe(1);
  expect(counts.unassigned).toBe(0);
  for (const view of VIEWS) expect(counts[view], view).toBe((await listInbox(db, { ...parseInbox({}), view }, dee)).rows.length);
});

it("shows a customer's other tickets only if they are the agent's", async () => {
  expect((await customerTickets(db, ann.email, mineId, dee)).map((t) => t.id)).toEqual([]);
  expect((await customerTickets(db, ann.email, mineId, full)).map((t) => t.id).sort()).toEqual([theirs, unassigned].sort());
});

it("treats someone else's ticket as missing everywhere", async () => {
  for (const id of [theirs, unassigned]) {
    expect(await team.getTicket(db, id, dee)).toBeNull();
    expect(await team.agentReply(db, dee, id, "hi", [])).toBeNull();
    expect(await team.addNote(db, dee, id, "hi")).toBe(false);
    expect(await team.updateTicket(db, dee, id, { status: "solved" })).toBeNull();
    expect(await addTag(db, dee, [id], "x")).toMatchObject({ added: 0 });
  }
  expect(await team.getTicket(db, mineId, dee)).not.toBeNull();
  expect(await team.getTicket(db, theirs, full)).not.toBeNull();
  expect((await db.select().from(tickets).where(eq(tickets.id, theirs)))[0]).toMatchObject({ status: "open", assignee: full.email });
});

it("tags and untags only tickets the agent can open", async () => {
  const tag = await addTag(db, full, [mineId, theirs], "billing");
  expect(await removeTag(db, dee, [mineId, theirs], tag!.id)).toBe(1);
  expect(await removeTag(db, full, [theirs], tag!.id)).toBe(1);
});

it("gives an attachment only if the ticket is open to the agent", async () => {
  const [message] = await db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, theirs));
  const [file] = await db
    .insert(attachments)
    .values({ id: crypto.randomUUID(), fileName: "a.pdf", contentType: "application/pdf", size: 1, uploader: ann.id, messageId: message.id })
    .returning();
  expect(await fileFor(db, file.id, { agent: full })).not.toBeNull();
  expect(await fileFor(db, file.id, { agent: dee })).toBeNull();
  await db.update(tickets).set({ assignee: dee.email }).where(eq(tickets.id, theirs));
  expect(await fileFor(db, file.id, { agent: dee })).not.toBeNull();
});

it("lets an agent hand a ticket on but loses sight of it", async () => {
  expect(await team.updateTicket(db, dee, mineId, { assignee: full.email })).toMatchObject({ changed: true });
  expect(await team.getTicket(db, mineId, dee)).toBeNull();
});

it("always gives admins everything and keeps scope when the role is saved again", async () => {
  await saveMember(db, "x", "dee@x.com", "agent", "assigned");
  expect(await getAgent(db, "Dee@x.com")).toMatchObject({ role: "agent", scope: "assigned" });
  await saveMember(db, "x", "dee@x.com", "agent");
  expect((await getAgent(db, "dee@x.com"))?.scope).toBe("assigned");
  await saveMember(db, "x", "dee@x.com", "admin");
  expect((await getAgent(db, "dee@x.com"))?.scope).toBe("all");
  await saveMember(db, "x", "dee@x.com", "agent", "all");
  expect((await getAgent(db, "dee@x.com"))?.scope).toBe("all");
});

it("says which tickets a team member may open", async () => {
  expect(await team.canOpen(db, theirs, full)).toBe(true);
  expect(await team.canOpen(db, theirs, dee)).toBe(false);
  expect(await team.canOpen(db, mineId, dee)).toBe(true);
  expect(await team.canOpen(db, 999_999, full)).toBe(false);
});
