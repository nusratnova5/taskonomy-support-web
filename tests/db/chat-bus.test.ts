import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { hashVisitor, ownerKey, postMessage, startChat } from "@/db/chats";
import { chatBus, type ChatEvent } from "@/lib/chat/bus";
import { close, db, empty, setup } from "./helpers";

const url = process.env.TEST_DATABASE_URL ?? "postgres://localhost:5432/taskonomy_support_test";
const owner = { visitorHash: hashVisitor("bus") };
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(check: () => boolean) {
  for (let i = 0; i < 100 && !check(); i++) await sleep(20);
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
