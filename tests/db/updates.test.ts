import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { importUpdates } from "@/db/import";
import * as team from "@/db/updates-admin";
import { listEntries, statusOverview } from "@/db/updates";
import { auditLog } from "@/db/schema";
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

it("shows the worst state, and incidents until they are resolved", async () => {
  await importUpdates(db, []);
  let view = await statusOverview(db);
  expect(view.overall).toBe("operational");
  await team.setComponentState(db, actor, view.components[1].id, "down");
  await team.setComponentState(db, actor, view.components[0].id, "degraded");
  const { id } = (await team.openIncident(db, actor, { title: "Sign-in fails", state: "investigating", body: "Looking." })) as { id: number };
  view = await statusOverview(db);
  expect(view.overall).toBe("down");
  expect(view.active.map((i) => i.title)).toEqual(["Sign-in fails"]);

  await team.addIncidentUpdate(db, actor, id, "resolved", "Fixed.");
  view = await statusOverview(db);
  expect(view.active).toEqual([]);
  expect(view.past[0].updates.map((u) => u.state)).toEqual(["resolved", "investigating"]);

  await team.addIncidentUpdate(db, actor, id, "monitoring", "It came back.");
  expect((await statusOverview(db)).active).toHaveLength(1);
  expect((await db.select().from(auditLog)).length).toBe(5);
});

it("says so when the incident is gone", async () => {
  expect(await team.addIncidentUpdate(db, actor, 999, "resolved", "x")).toHaveProperty("error");
});

it("does not let an old page reopen a resolved incident", async () => {
  const { id } = (await team.openIncident(db, actor, { title: "T", state: "investigating", body: "b" })) as { id: number };
  const seen = (await statusOverview(db)).active[0].updates[0].id;
  await team.addIncidentUpdate(db, actor, id, "resolved", "Fixed.", seen);
  expect(await team.addIncidentUpdate(db, actor, id, "investigating", "note", seen)).toHaveProperty("error");
  expect((await statusOverview(db)).active).toEqual([]);
});

it("does not let an old page undo a colleague's state change", async () => {
  await importUpdates(db, []);
  const [part] = (await statusOverview(db)).components;
  await team.setComponentState(db, actor, part.id, "down", "operational");
  expect(await team.setComponentState(db, actor, part.id, "operational", "operational")).toHaveProperty("error");
  expect((await statusOverview(db)).components[0].state).toBe("down");
});

it("adds a new part at the end, even after removals", async () => {
  await importUpdates(db, []);
  const [first, second] = (await statusOverview(db)).components;
  await team.deleteComponent(db, actor, first.id);
  await team.deleteComponent(db, actor, second.id);
  await team.addComponent(db, actor, "New");
  expect((await statusOverview(db)).components.at(-1)?.name).toBe("New");
});
