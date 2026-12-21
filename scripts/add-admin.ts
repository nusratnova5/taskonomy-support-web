import { loadEnvConfig } from "@next/env";
import { saveMember } from "../src/db/team";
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
  const result = await saveMember(db, "command line", email, role);
  await db.$client.end();
  if ("error" in result) {
    console.error(result.error);
    process.exit(1);
  }
  console.log(`Added as ${role}.`);
}

void main();
