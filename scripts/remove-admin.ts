import { loadEnvConfig } from "@next/env";
import { removeMember } from "../src/db/team";
import { getDb } from "../src/db/client";

async function main() {
  const email = process.argv[2];
  if (!email?.includes("@")) {
    console.error("Usage: npm run admin:remove -- person@example.com");
    process.exit(1);
  }
  loadEnvConfig(process.cwd());
  const db = getDb();
  const result = await removeMember(db, "command line", email);
  await db.$client.end();
  console.log("error" in result ? result.error : "Removed from the team.");
}

void main();
