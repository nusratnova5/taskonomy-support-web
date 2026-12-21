import { loadEnvConfig } from "@next/env";
import { getDb } from "../src/db/client";
import { housekeeping } from "../src/db/housekeeping";
import { deleteFile } from "../src/lib/files/storage";

async function main() {
  loadEnvConfig(process.cwd());
  const db = getDb();
  const keys = await housekeeping(db);
  for (const key of keys) await deleteFile(key);
  await db.$client.end();
  console.log(`Housekeeping done, ${keys.length} unsent files removed.`);
}

void main();
