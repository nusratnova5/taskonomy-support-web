import { loadEnvConfig } from "@next/env";

// Sends one real email through the configured server: npm run mail:test -- you@example.com
async function main() {
  const to = process.argv[2];
  if (!to?.includes("@")) {
    console.error("Usage: npm run mail:test -- you@example.com");
    process.exit(1);
  }
  loadEnvConfig(process.cwd());
  const { deliver, canEmail } = await import("../src/lib/mail/send");
  if (!canEmail()) {
    console.error("Email is not set up: see SMTP_HOST, SMTP_PASSWORD and MAIL_FROM in .env.example.");
    process.exit(1);
  }
  const ok = await deliver({ to, subject: "Taskonomy Support test email", text: "If you can read this, outgoing email works." });
  console.log(ok ? `Sent to ${to}.` : "Failed: see the error above.");
  process.exit(ok ? 0 : 1);
}
main();
