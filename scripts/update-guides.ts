import { readFileSync } from "node:fs";
import { loadEnvConfig } from "@next/env";
import { getDb } from "../src/db/client";
import { updateGuides } from "../src/db/update-guides";

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const oldFile = args.find((arg) => !arg.startsWith("--"));
  if (!oldFile) {
    console.error("Usage: npm run content:update -- <old guides file> [--apply]");
    process.exitCode = 1;
    return;
  }
  const before = readFileSync(oldFile, "utf8");
  const after = readFileSync("content/guides.md", "utf8");

  loadEnvConfig(process.cwd());
  const db = getDb();
  try {
    const { updated, kept, missing, current } = await updateGuides(db, before, after, { apply });
    const list = (label: string, slugs: string[]) => slugs.length && console.log(`${label} (${slugs.length}): ${slugs.join(", ")}`);
    list(apply ? "Updated" : "Would update", updated);
    list("Kept, edited by the team", kept);
    list("Not on this site", missing);
    list("Already up to date", current);
    if (!apply) console.log("Nothing was saved. Add --apply to save.");
  } finally {
    await db.$client.end();
  }
}

void main();
