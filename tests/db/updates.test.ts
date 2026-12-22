import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { importUpdates } from "@/db/import";
import * as team from "@/db/updates-admin";
import { listEntries } from "@/db/updates";
import { close, db, empty, setup } from "./helpers";

const actor = "agent@x.com";
const seeds = JSON.parse(readFileSync("content/changelog.json", "utf8"));
beforeAll(setup);
beforeEach(empty);
afterAll(close);

const entry = { releasedOn: "2026-12-01", title: "News", body: "Text", status: "draft" as const };

it("imports the changelog and four parts once", async () => {
  expect(await importUpdates(db, seeds)).toEqual({ entries: 18, components: 4 });
  expect(await importUpdates(db, seeds)).toEqual({ entries: 0, components: 0 });
  expect((await listEntries(db))[0].releasedOn).toBe("2026-12-03");
});

it("hides drafts", async () => {
  await team.saveEntry(db, actor, entry);
  expect(await listEntries(db)).toEqual([]);
});

it("does not let an older copy overwrite a newer entry", async () => {
  const { id } = (await team.saveEntry(db, actor, entry)) as { id: number };
  const [row] = await team.allEntries(db);
  const version = row.updatedAt.toISOString();
  expect(await team.saveEntry(db, actor, { ...entry, id, version, body: "first" })).toHaveProperty("id");
  expect(await team.saveEntry(db, actor, { ...entry, id, version, body: "second" })).toHaveProperty("error");
});
