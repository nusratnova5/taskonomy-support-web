import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { logSearch, searchContent, suggestGuides, type Hit } from "@/db/search";
import { articles, searchLog, topics } from "@/db/schema";
import { record } from "@/lib/search/record";
import { suggest } from "@/lib/search/suggest";
import { wordsIn } from "@/lib/search/words";
import { close, db, empty, setup } from "./helpers";
import { seed } from "./seed";

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await seed();
});
afterAll(close);

const lineOf = (hit?: Hit) => hit?.snippet.map((piece) => piece.text).join("");
const found = (hit: Hit) => hit.snippet.filter((piece) => piece.match).map((piece) => piece.text);

describe("searchContent", () => {
  it("matches the start of a word, in published guides and FAQs only", async () => {
    const hits = await searchContent(db, "biomet");
    expect(hits.map((h) => h.title).sort()).toEqual([
      "Biometric attendance devices",
      "Do you support biometric clocks?",
    ]);
    expect(hits.find((h) => h.kind === "guide")?.href).toBe("/docs/time/biometric");
  });
  it.each(["", "   ", "\"'&|!():*<>", "'; drop table articles; --", "the"])(
    "copes with %j",
    async (query) => expect(await searchContent(db, query)).toEqual([]),
  );
  it("records what people searched for", async () => {
    await logSearch(db, "x".repeat(500), 0);
    const [row] = await db.select().from(searchLog);
    expect(row.query).toHaveLength(200);
  });
});

it.each(["biometri", "attendan", "terminal doesn't", "can't connect ZKTeco"])("finds the guide for %j", async (query) => {
  expect((await searchContent(db, query)).map((h) => h.href)).toContain("/docs/time/biometric");
});

it("matches a half-typed long word", async () =>
  expect((await searchContent(db, "notifica")).map((h) => h.href)).toContain("/docs/time/biometric"));

it("gives each result its topic and a plain line of text", async () => {
  for (const kind of ["guide", "faq"]) {
    const hit = (await searchContent(db, "biometric")).find((h) => h.kind === kind);
    expect(hit?.topic).toBe("Time");
    expect(lineOf(hit)).toBeTruthy();
    expect(lineOf(hit)).not.toMatch(/[<>#*`\[\]]/);
  }
  expect(found((await searchContent(db, "terminal"))[0])).toEqual(["terminal"]);
});

describe("suggest", () => {
  it("does not record live typing", async () => {
    const answer = await suggest(db, "biomet", "1.1.1.1");
    expect(answer.status === 200 && answer.hits).toHaveLength(2);
    expect(await db.select().from(searchLog)).toEqual([]);
  });
  it("ignores a query shorter than 2 letters", async () =>
    expect(await suggest(db, " b ", "1.1.1.1")).toEqual({ status: 200, hits: [] }));
  it("stops at 120 a minute for one visitor", async () => {
    for (let i = 0; i < 120; i++) await suggest(db, "biomet", "2.2.2.2");
    expect(await suggest(db, "biomet", "2.2.2.2")).toEqual({ status: 429 });
    expect((await suggest(db, "biomet", "3.3.3.3")).status).toBe(200);
  }, 30_000);
});

describe("record", () => {
  const rows = async () => (await db.select().from(searchLog)).map((r) => [r.query, r.results]);
  it("counts the results itself", async () => {
    await record(db, " biomet ", "1.1.1.1");
    await record(db, "zzz", "1.1.1.1");
    await record(db, " ", "1.1.1.1");
    expect(await rows()).toEqual([["biomet", 2], ["zzz", 0]]);
  });
  it("stops at 30 a minute for one visitor", async () => {
    for (let i = 0; i < 31; i++) await record(db, "zzz", "4.4.4.4");
    expect(await rows()).toHaveLength(30);
  });
});

it("keeps the line of text on one line", async () => {
  await db.execute(sql`update articles set body = 'Connect a' || chr(10) || chr(10) || 'ZKTeco   terminal'`);
  expect(lineOf((await searchContent(db, "zkteco"))[0])).not.toMatch(/\s\s|\n/);
});

it("marks other forms of a word, and a half-typed one", async () => {
  expect(found((await searchContent(db, "connecting"))[0])).toEqual(["Connect"]);
  expect(found((await searchContent(db, "notifica"))[0])).toEqual(["notifications"]);
});

it("leaves pictures and link addresses out of the line of text", async () => {
  await db.execute(sql`update articles set body = '![The sign-in page](/guides/a.webp)' || chr(10) || chr(10) || 'Open [the ZKTeco page](https://x.com/zkteco).'`);
  expect(lineOf((await searchContent(db, "zkteco"))[0])).toBe("Open the ZKTeco page.");
});

describe("the way people type", () => {
  beforeEach(async () => {
    const [topic] = await db.select().from(topics);
    await db.insert(articles).values([
      { topicId: topic.id, slug: "sign-in", title: "Sign in and create an account", body: "Enter your email and password.", status: "published" },
      { topicId: topic.id, slug: "about", title: "What is Taskonomy?", body: "An app for teams. Sign in to start. Sign in with a password. Sign in, sign in.", status: "published" },
      { topicId: topic.id, slug: "tasks", title: "Tasks and comments", body: "Add a task.", status: "published" },
    ]);
  });
  const titles = async (query: string) => (await searchContent(db, query)).map((hit) => hit.title);

  it.each(["login", "log in", "Sign-in", "login problem", "I can't log in"])("puts signing in first for %j", async (query) => {
    expect((await titles(query))[0]).toBe("Sign in and create an account");
  });
  it.each(["pasword", "passwrod", "my pasword"])("puts %j right", async (query) => {
    expect(await titles(query)).toContain("Sign in and create an account");
  });
  it("finds tasks for a to-do list, and not every page with the name of the app", async () => {
    expect(await titles("to-do list")).toEqual(["Tasks and comments"]);
  });
  it.each(["asdkjh", "zz", "qwertyuiop"])("still finds nothing for %j", async (query) => {
    expect(await titles(query)).toEqual([]);
  });
  it.each([["talk to a human", "/contact"], ["phone number", "/contact"], ["where is my ticket", "/tickets"]])("sends %j to a page", async (query, href) => {
    expect((await searchContent(db, query))[0]).toMatchObject({ kind: "page", href });
  });
  it("puts a whole word before the start of a longer one", async () => {
    const [topic] = await db.select().from(topics);
    await db.insert(articles).values([
      { topicId: topic.id, slug: "contacts", title: "Contact details", body: "Your address, their address, every address.", status: "published" },
      { topicId: topic.id, slug: "people", title: "Members and teams", body: "Select Add members to invite someone.", status: "published" },
      { topicId: topic.id, slug: "leave", title: "Leave requests", body: "Ask for leave.", status: "published" },
      { topicId: topic.id, slug: "bell", title: "Notifications", body: "Choose which emails you get.", status: "published" },
    ]);
    const order = await titles("add");
    expect(order).toContain("Contact details");
    expect(order.indexOf("Members and teams")).toBeLessThan(order.indexOf("Contact details"));
    expect(found((await searchContent(db, "add")).find((hit) => hit.title === "Members and teams")!)).toEqual(["Add"]);
    expect((await titles("how do i add my coworker"))[0]).toBe("Members and teams");
    expect((await titles("take a day off"))[0]).toBe("Leave requests");
    expect((await titles("too many emails"))[0]).toBe("Notifications");
    expect((await titles("turn off notifications"))[0]).toBe("Notifications");
    expect((await titles("add a task"))[0]).toBe("Tasks and comments");
    expect((await titles("my work"))[0]).toBe("Tasks and comments");
    expect(wordsIn("add a person")).toContain("invite");
    expect(wordsIn("add a person to a task")).toEqual(["a", "person", "to", "a", "task"]);
    expect((await searchContent(db, "price per person")).map((hit) => hit.kind)).not.toContain("page");
    expect((await suggestGuides(db, "I want a day off"))[0].title).toBe("Leave requests");
  });
  it.each([["it is not working", "/contact"], ["help", "/contact"], ["talk to a real person", "/contact"], ["how to use taskonomy", "/docs"], ["getting started", "/docs"]])("sends %j to %s", async (query, href) => {
    expect((await searchContent(db, query))[0]).toMatchObject({ kind: "page", href });
  });
  it("suggests nothing for a question that says nothing", async () => {
    expect(await suggestGuides(db, "help please")).toEqual([]);
    expect((await suggestGuides(db, "I forgot my password"))[0].title).toBe("Sign in and create an account");
  });
});
