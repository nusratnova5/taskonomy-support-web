import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { chatMessages, chats, users } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";

type Sender = { id: string; email: string; name: string | null } | null;
let signedIn: Sender = null;
let jar = new Map<string, string>();
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
  }),
}));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
vi.mock("@/lib/auth/session", () => ({ getSessionUser: async () => signedIn }));
const later: (() => unknown)[] = [];
vi.mock("next/server", () => ({ after: (task: () => unknown) => void later.push(task) }));
const respond = vi.fn(async () => "answered");
vi.mock("@/lib/chat/respond", () => ({ respond }));

const { sendChatMessage, submitChatContact } = await import("@/app/chat/actions");

beforeAll(setup);
beforeEach(async () => {
  await empty();
  signedIn = null;
  jar = new Map();
  later.length = 0;
  respond.mockReset().mockResolvedValue("answered");
});
afterAll(close);

const form = (body: string) => {
  const data = new FormData();
  data.set("body", body);
  return data;
};

it("starts a chat for a visitor and reuses it for the next message", async () => {
  expect(await sendChatMessage({}, form("hello"))).toEqual({ sent: 1 });
  expect(jar.get("chat_visitor")).toMatch(/^[\w-]{43}$/);
  expect(await sendChatMessage({ sent: 1 }, form("again"))).toEqual({ sent: 2 });
  const rows = await db.select().from(chats);
  expect(rows).toHaveLength(1);
  expect(rows[0].userId).toBeNull();
  const messages = await db.select().from(chatMessages);
  expect(messages.map((m) => [m.authorKind, m.authorName, m.body])).toEqual([
    ["customer", "Visitor", "hello"],
    ["customer", "Visitor", "again"],
  ]);
});

it("refuses an empty message and one that is too long", async () => {
  expect(await sendChatMessage({}, form("   "))).toEqual({ error: "Fill in the message." });
  expect(await sendChatMessage({}, form("x".repeat(2001)))).toEqual({ error: "The message is too long." });
  expect(await db.select().from(chats)).toEqual([]);
});

it("ties a signed-in customer's chat to their account", async () => {
  const [ann] = await db.insert(users).values({ email: "ann@x.com", name: "Ann" }).returning();
  signedIn = { id: ann.id, email: ann.email, name: "Ann" };
  await sendChatMessage({}, form("hi"));
  const [chat] = await db.select().from(chats);
  expect(chat).toMatchObject({ userId: ann.id, visitorHash: null, email: "ann@x.com", name: "Ann" });
  expect(jar.has("chat_visitor")).toBe(false);
  const [message] = await db.select().from(chatMessages);
  expect(message.authorName).toBe("Ann");
});

it("gives a second visitor a chat of their own", async () => {
  await sendChatMessage({}, form("first visitor"));
  jar = new Map();
  await sendChatMessage({}, form("second visitor"));
  expect(await db.select().from(chats)).toHaveLength(2);
});

it("asks the assistant for a reply after the message is saved, without making the customer wait", async () => {
  await sendChatMessage({}, form("hello"));
  expect(respond).not.toHaveBeenCalled();
  expect(later).toHaveLength(1);
  await later[0]();
  const [chat] = await db.select().from(chats);
  // No GEMINI_API_KEY in tests, so there is no model.
  expect(respond).toHaveBeenCalledWith(db, chat.id, null);
});

it("never lets an assistant failure reach the customer", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  respond.mockRejectedValue(new Error("boom"));
  expect(await sendChatMessage({}, form("hello"))).toEqual({ sent: 1 });
  await expect(Promise.resolve(later[0]())).resolves.toBeUndefined();
});

const contact = (name: string, email: string) => {
  const data = new FormData();
  data.set("name", name);
  data.set("email", email);
  return data;
};

it("saves a visitor's name and email and makes the ticket", async () => {
  await sendChatMessage({}, form("Please help"));
  expect(await submitChatContact({}, contact("Vic", "Vic@X.com"))).toEqual({ sent: 1 });
  const [chat] = await db.select().from(chats);
  expect(chat).toMatchObject({ name: "Vic", email: "vic@x.com" });
  expect(chat.ticketId).not.toBeNull();
});

it("refuses a missing name, a bad address, or contact before any message", async () => {
  expect(await submitChatContact({}, contact("Vic", "x"))).toEqual({ error: "Enter a valid email address." });
  expect(await submitChatContact({}, contact("", "v@x.com"))).toEqual({ error: "Fill in the name." });
  expect(await submitChatContact({}, contact("Vic", "v@x.com"))).toEqual({ error: "Send a message first." });
});
