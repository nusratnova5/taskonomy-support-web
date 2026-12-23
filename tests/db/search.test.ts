import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { logSearch, searchContent, type Hit } from "@/db/search";
import { searchLog } from "@/db/schema";
import { record } from "@/lib/search/record";
import { suggest } from "@/lib/search/suggest";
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
