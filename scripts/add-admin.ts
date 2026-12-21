import { loadEnvConfig } from "@next/env";
import { addAgent } from "../src/db/agents";
import { getDb } from "../src/db/client";

async function main() {
  const email = process.argv[2];
  const role = process.argv[3] === "agent" ? "agent" : "admin";
  if (!email?.includes("@")) {
    console.error("Usage: npm run admin:add -- person@example.com [agent]");
    process.exit(1);
  }
  loadEnvConfig(process.cwd());
  const db = getDb();
  await addAgent(db, email, role);
  await db.$client.end();
  console.log(`Added as ${role}.`);
}

void main();
