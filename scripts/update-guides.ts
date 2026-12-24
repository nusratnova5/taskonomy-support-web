import { readFileSync } from "node:fs";
import { loadEnvConfig } from "@next/env";
import { getDb } from "../src/db/client";
import { updateFaqs } from "../src/db/update-faqs";
import { updateGuides } from "../src/db/update-guides";

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const [oldGuides, oldFaqs] = args.filter((arg) => !arg.startsWith("--"));
  if (!oldGuides) {
    console.error("Usage: npm run content:update -- <old guides file> [<old FAQ file>] [--apply]");
    process.exitCode = 1;
    return;
  }
  // Everything is read first, so a wrong file name changes nothing.
  const read = (file: string) => readFileSync(file, "utf8");
  const guides = [read(oldGuides), read("content/guides.md")] as const;
  const faqs = oldFaqs ? ([JSON.parse(read(oldFaqs)), JSON.parse(read("content/faqs.json"))] as const) : null;

  loadEnvConfig(process.cwd());
  const db = getDb();
  const list = (label: string, names: string[]) => names.length && console.log(`${label} (${names.length}): ${names.join(", ")}`);
  const show = ({ added = [], updated, kept, missing, current }: { added?: string[]; updated: string[]; kept: string[]; missing: string[]; current: string[] }) => {
    list(apply ? "Added" : "Would add", added);
    list(apply ? "Updated" : "Would update", updated);
    list("Kept, edited by the team", kept);
    list("Not on this site", missing);
    list("Already up to date", current);
  };
  try {
    console.log("Guides");
    show(await updateGuides(db, ...guides, { apply }));
    if (faqs) {
      console.log("\nFAQs");
      show(await updateFaqs(db, ...faqs, { apply }));
    }
    if (!apply) console.log("\nNothing was saved. Add --apply to save.");
  } finally {
    await db.$client.end();
  }
}

void main();
