import { NextRequest } from "next/server";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import * as team from "@/db/agent-tickets";
import { fileFor } from "@/db/attachments";
import { attachments } from "@/db/schema";
import * as mine from "@/db/tickets";
import { close, db, empty, setup } from "./helpers";

const ann = { id: "11111111-1111-4111-8111-111111111111", email: "ann@x.com", name: "Ann" };
const bob = { id: "22222222-2222-4222-8222-222222222222", email: "bob@x.com", name: "Bob" };
let signedIn: typeof ann | null = null;
vi.mock("server-only", () => ({}));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
vi.mock("@/lib/auth/session", () => ({ getSessionUser: async () => signedIn }));

const { POST } = await import("@/app/api/attachments/route");
const { GET } = await import("@/app/api/attachments/[id]/route");

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "support-"));
  vi.stubEnv("STORAGE_DIR", dir);
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://localhost:3000");
  await setup();
});
beforeEach(async () => {
  await empty();
  signedIn = ann;
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(dir, { recursive: true });
  await close();
});

async function upload(content: string, name = "a.pdf", origin = "http://localhost:3000") {
  const form = new FormData();
  form.set("file", new File([content], name));
  const encoded = new Response(form);
  const body = await encoded.arrayBuffer();
  return POST(new NextRequest("http://localhost:3000/api/attachments", {
    method: "POST",
    body,
    headers: { origin, "content-type": encoded.headers.get("content-type")!, "content-length": String(body.byteLength) },
  }));
}
const download = (id: string) => GET(new NextRequest(`http://localhost:3000/api/attachments/${id}`), { params: Promise.resolve({ id }) });
const ticketInput = { topicId: null, subject: "S", body: "B", priority: "normal" as const, workspace: null };

it("accepts only signed-in people, from this site, with real images or PDFs", async () => {
  expect((await upload("%PDF-1.7", "a.pdf", "https://evil.com")).status).toBe(403);
  expect((await upload("<script>", "a.pdf")).status).toBe(415);
  signedIn = null;
  expect((await upload("%PDF-1.7")).status).toBe(401);
});

it("gives a file only to its owner and the team", async () => {
  const { id } = await (await upload("%PDF-1.7 mine")).json();
  expect((await download(id)).status).toBe(404); // not sent yet
  await mine.createTicket(db, ann, { ...ticketInput, attachments: [id] });
  const own = await download(id);
  expect(own.status).toBe(200);
  expect(own.headers.get("content-disposition")).toContain("attachment");
  signedIn = bob;
  expect((await download(id)).status).toBe(404);
  expect(await fileFor(db, id, { agent: true })).not.toBeNull();
});

it("cannot attach someone else's upload", async () => {
  const { id } = await (await upload("%PDF-1.7 ann")).json();
  await expect(mine.createTicket(db, bob, { ...ticketInput, attachments: [id] })).rejects.toThrow("Attach the files again");
  expect(await team.queue(db, {})).toEqual([]);
});

it("clears out anyone's abandoned uploads", async () => {
  await upload("%PDF-1.7 old");
  await db.update(attachments).set({ createdAt: new Date(Date.now() - 2 * 86_400_000) });
  signedIn = bob;
  await upload("%PDF-1.7 new");
  expect(await db.select().from(attachments)).toHaveLength(1);
});

it("stops someone hoarding unsent files", async () => {
  await db.insert(attachments).values({ id: crypto.randomUUID(), uploader: ann.id, fileName: "a", contentType: "application/pdf", size: 100 * 1024 * 1024 });
  expect((await upload("%PDF-1.7")).status).toBe(429);
});
