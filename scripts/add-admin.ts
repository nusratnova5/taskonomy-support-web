import { loadEnvConfig } from "@next/env";
import { addAgent } from "../src/db/agents";
import { getDb } from "../src/db/client";

async function main() {
  const email = process.argv[2];
  if (!email?.includes("@")) {
    console.error("Usage: npm run admin:add -- person@example.com");
    process.exit(1);
  }
  loadEnvConfig(process.cwd());
  const db = getDb();
  await addAgent(db, email, "admin");
  await db.$client.end();
  console.log("Admin added.");
}

void main();
