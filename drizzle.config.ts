import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

// The same .env.local the app and the admin scripts read.
loadEnvConfig(process.cwd());

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "postgres://localhost:5432/taskonomy_support" },
});
