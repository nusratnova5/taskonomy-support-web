import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { getArticle, getTopic, listFaqs, navTopics, popularArticles, publishedPaths } from "@/db/content";
import { close, db, empty, setup } from "./helpers";
import { seed } from "./seed";

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await seed();
});
afterAll(close);

it("never shows a draft", async () => {
  expect(await navTopics(db)).toMatchObject([{ slug: "time", guides: [{ slug: "biometric" }] }]);
  expect((await getTopic(db, "time"))?.articles.map((a) => a.slug)).toEqual(["biometric"]);
  expect(await getArticle(db, "time", "secret")).toBeNull();
  expect((await popularArticles(db, 5)).map((a) => a.slug)).toEqual(["biometric"]);
  expect(await listFaqs(db)).toHaveLength(1);
  expect(await publishedPaths(db)).toEqual(["/docs/time", "/docs/time/biometric"]);
});

it("finds a guide only under its own topic", async () => {
  expect(await getArticle(db, "time", "biometric")).toMatchObject({ topic: { slug: "time" }, related: [] });
  expect(await getArticle(db, "other", "biometric")).toBeNull();
});

it("lists published guides under their topics, for the home page and sidebar", async () =>
  expect(await navTopics(db)).toEqual([
    { slug: "time", title: "Time", guides: [{ slug: "biometric", title: "Biometric attendance devices" }] },
  ]));
