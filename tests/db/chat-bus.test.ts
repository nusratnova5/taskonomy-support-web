import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { hashVisitor, ownerKey, postMessage, startChat } from "@/db/chats";
import { chatBus, type ChatEvent } from "@/lib/chat/bus";
import { close, db, empty, setup } from "./helpers";

const url = process.env.TEST_DATABASE_URL ?? "postgres://localhost:5432/taskonomy_support_test";
const owner = { visitorHash: hashVisitor("bus") };
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(check: () => boolean, ms = 2000) {
  for (let i = 0; i < ms / 20 && !check(); i++) await sleep(20);
  expect(check()).toBe(true);
}

beforeAll(setup);
beforeEach(empty);
afterAll(close);

it("delivers an event after the message is committed, and not if it is rolled back", async () => {
  const bus = chatBus(url);
  const seen: ChatEvent[] = [];
  const stop = bus.subscribe((event) => seen.push(event));
  await bus.ready();
  const chat = await startChat(db, owner, { name: null, email: null });

  await expect(
    db.transaction(async (tx) => {
      await postMessage(tx, chat, { authorKind: "customer", authorName: "V", body: "gone" });
      throw new Error("rolled back");
    }),
  ).rejects.toThrow("rolled back");
  await sleep(150);
  expect(seen).toEqual([]);

  let committed = false;
  await db.transaction(async (tx) => {
    await postMessage(tx, chat, { authorKind: "customer", authorName: "V", body: "kept" });
    await sleep(150);
    expect(seen).toEqual([]);
    committed = true;
  });
  expect(committed).toBe(true);
  await until(() => seen.length === 1);
  expect(seen[0]).toEqual({ chatId: chat.id, owner: ownerKey(owner), kind: "message" });
  stop();
});

it("stops listening when the last subscriber leaves", async () => {
  const bus = chatBus(url);
  const stop = bus.subscribe(() => {});
  await bus.ready();
  expect(bus.isListening()).toBe(true);
  stop();
  await until(() => !bus.isListening());
});

it("counts open streams per owner", () => {
  const bus = chatBus(url);
  const first = bus.track("v:x");
  const second = bus.track("v:x");
  first();
  expect(bus.isOnline("v:x")).toBe(true);
  second();
  expect(bus.isOnline("v:x")).toBe(false);
});

it("tells subscribers to catch up after the listening connection was lost and restored", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const bus = chatBus(url);
  const seen: ChatEvent[] = [];
  let resynced = 0;
  const stop = bus.subscribe((event) => seen.push(event), () => resynced++);
  await bus.ready();
  await db.execute(sql`select pg_terminate_backend(pid) from pg_stat_activity where query = 'LISTEN chat' and pid <> pg_backend_pid()`);
  await until(() => resynced === 1, 8000);
  await bus.ready();
  const chat = await startChat(db, owner, { name: null, email: null });
  await postMessage(db, chat, { authorKind: "customer", authorName: "V", body: "after the gap" });
  await until(() => seen.length === 1);
  stop();
}, 15_000);

it("replaces a listener left behind by an older version of the code, as a dev server reload can", () => {
  const globals = globalThis as unknown as { chatBusState?: unknown };
  globals.chatBusState = { url, client: null, handlers: new Set(), online: new Map(), ready: Promise.resolve(), retry: null, delay: 1000 };
  const stop = chatBus(url).subscribe(() => {}, () => {});
  stop();
});
