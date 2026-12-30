import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import * as team from "@/db/agent-tickets";
import { agents, attachments } from "@/db/schema";
import * as mine from "@/db/tickets";
import { putFile } from "@/lib/files/storage";
import { ann, ask, boss, people } from "./forum-seed";
import { close, db, empty, setup, join } from "./helpers";

vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
const { replyMails } = await import("@/lib/mail/notify");

// A real 1x1 PNG, and some bytes that only claim to be one.
const PNG = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));
let dir: string;
let id: number;
beforeAll(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "mail-"));
  vi.stubEnv("STORAGE_DIR", dir);
  await setup();
});
beforeEach(async () => {
  await empty();
  await people();
  await db.insert(agents).values({ email: boss.email, role: "admin" });
  await join(boss.email);
  id = await ask("Export");
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(dir, { recursive: true });
  await close();
});

let n = 0;
async function attach(messageId: number, name: string, type: string, bytes: Uint8Array, size = bytes.length) {
  const file = `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;
  await putFile(file, bytes, type);
  await db.insert(attachments).values({ id: file, messageId, uploader: ann.id, fileName: name, contentType: type, size });
}

const agentReply = async () => (await team.agentReply(db, boss, id, "Here is the fix", [], boss.id, null))!;

it("carries a team reply's pictures inside the email, and lists other files by name", async () => {
  const saved = await agentReply();
  await attach(saved.messageId, "shot.png", "image/png", PNG);
  await attach(saved.messageId, "report.pdf", "application/pdf", new TextEncoder().encode("%PDF-1.4"));
  const [mail] = await replyMails(db, saved, "agent");
  expect(mail.to).toBe(ann.email);
  expect(mail.images).toHaveLength(1);
  expect(mail.images![0]).toMatchObject({ name: "shot.png", contentType: "image/png" });
  expect(mail.html).toContain(`src="cid:${mail.images![0].cid}"`);
  expect(mail.text).toContain("[Image: shot.png]");
  expect(mail.text).toContain("Also attached: report.pdf");
  expect(mail.html).toContain("Also attached: report.pdf");
});

it("shows a customer's pictures to the team", async () => {
  const saved = (await mine.replyAsCustomer(db, ann, id, "See this", [], null))!;
  await attach(saved.messageId, "error.png", "image/png", PNG);
  const [mail] = await replyMails(db, saved, "customer");
  expect(mail.to).toBe(boss.email);
  expect(mail.images).toHaveLength(1);
});

it("does not show a file that only claims to be a picture, or one that is too big, and still sends the email", async () => {
  const saved = await agentReply();
  await attach(saved.messageId, "fake.png", "image/png", new TextEncoder().encode("<script>alert(1)</script>"));
  await attach(saved.messageId, "huge.png", "image/png", PNG, 3 * 1024 * 1024);
  await attach(saved.messageId, "logo.svg", "image/svg+xml", new TextEncoder().encode("<svg/>"));
  const [mail] = await replyMails(db, saved, "agent");
  expect(mail.images).toBeUndefined();
  expect(mail.text).toContain("Also attached: fake.png, huge.png, logo.svg");
  expect(mail.html).not.toContain("cid:");
});

it("shows at most four pictures", async () => {
  const saved = await agentReply();
  for (let i = 0; i < 6; i++) await attach(saved.messageId, `p${i}.png`, "image/png", PNG);
  const [mail] = await replyMails(db, saved, "agent");
  expect(mail.images).toHaveLength(4);
  expect(mail.text).toContain("Also attached: p4.png, p5.png");
});
