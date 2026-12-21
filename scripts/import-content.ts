import { readFileSync } from "node:fs";
import { loadEnvConfig } from "@next/env";
import { getDb } from "../src/db/client";
import { importContent } from "../src/db/import";

async function main() {
  loadEnvConfig(process.cwd());
  const db = getDb();
  const added = await importContent(
    db,
    readFileSync("content/guides.md", "utf8"),
    JSON.parse(readFileSync("content/faqs.json", "utf8")),
  );
  await db.$client.end();
  console.log(`Added ${added.guides} guides and ${added.faqs} FAQs.`);
}

void main();
