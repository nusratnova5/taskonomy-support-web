import { loadEnvConfig } from "@next/env";
import { removeAgent } from "../src/db/agents";
import { getDb } from "../src/db/client";

async function main() {
  const email = process.argv[2];
  if (!email?.includes("@")) {
    console.error("Usage: npm run admin:remove -- person@example.com");
    process.exit(1);
  }
  loadEnvConfig(process.cwd());
  const db = getDb();
  const removed = await removeAgent(db, email);
  await db.$client.end();
  console.log(removed ? "Removed from the team." : "That address was not on the team.");
}

void main();
