import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { listAgents } from "@/db/agent-tickets";
import { addUpload } from "@/db/attachments";
import { saveMember } from "@/db/team";
import { users } from "@/db/schema";
import { close, db, empty, join, setup } from "./helpers";

const person = (id: number, email: string) => ({ id: `${id}1111111-1111-4111-8111-111111111111`, email, name: email });
const boss = person(1, "boss@x.com");
const writer = person(2, "writer@x.com");
const agent = person(3, "agent@x.com");
const customer = person(4, "ann@x.com");
let signedIn: typeof boss | null = null;
vi.mock("server-only", () => ({}));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
vi.mock("@/lib/auth/session", () => ({ getSessionUser: async () => signedIn }));

const { POST } = await import("@/app/api/pictures/route");
const { GET } = await import("@/app/api/pictures/[id]/route");

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "support-"));
  vi.stubEnv("STORAGE_DIR", dir);
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://localhost:3000");
  await setup();
});
beforeEach(async () => {
  await empty();
  await saveMember(db, boss.email, boss.email, "admin");
  await saveMember(db, boss.email, writer.email, "agent", "all", ["content"]);
  await saveMember(db, boss.email, agent.email, "agent", "all", []);
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(dir, { recursive: true });
  await close();
});

async function upload(content: BlobPart, origin = "http://localhost:3000") {
  const form = new FormData();
  form.set("file", new File([content], "a.png"));
  const encoded = new Response(form);
  const body = await encoded.arrayBuffer();
  return POST(new NextRequest("http://localhost:3000/api/pictures", {
    method: "POST",
    body,
    headers: { origin, "content-type": encoded.headers.get("content-type")!, "content-length": String(body.byteLength) },
  }));
}
const open = (id: string) => GET(new NextRequest(`http://localhost:3000/api/pictures/${id}`), { params: Promise.resolve({ id }) });

it("takes pictures only from people who may edit the guides", async () => {
  for (const [who, status] of [[null, 401], [customer, 403], [agent, 403], [writer, 200], [boss, 200]] as const) {
    signedIn = who;
    expect((await upload(PNG)).status).toBe(status);
  }
  expect((await upload(PNG, "https://evil.com")).status).toBe(403);
});

it("takes only real pictures", async () => {
  signedIn = boss;
  expect((await upload("<svg onload=alert(1)>")).status).toBe(415);
  expect((await upload("%PDF-1.7")).status).toBe(415);
  expect((await upload(new Uint8Array(6 * 1024 * 1024))).status).toBe(413);
});

it("shows a picture to anyone, but never a ticket file", async () => {
  signedIn = boss;
  const { url } = await (await upload(PNG)).json();
  signedIn = null;
  const shown = await open(url.split("/").at(-1));
  expect([shown.status, shown.headers.get("content-type")]).toEqual([200, "image/png"]);
  expect(new Uint8Array(await shown.arrayBuffer())).toEqual(PNG);
  const id = crypto.randomUUID();
  await addUpload(db, { id, uploader: customer.id, fileName: "a.png", contentType: "image/png", size: 1 });
  expect((await open(id)).status).toBe(404);
  expect((await open("../../etc/passwd")).status).toBe(404);
});

it("lists the team by name, and tells two people with one name apart", async () => {
  const named = async (rows: [typeof boss, string][]) => {
    await db.delete(users);
    await db.insert(users).values(rows.map(([who, name]) => ({ id: who.id, email: who.email, name, emailVerified: true })));
    // Confirmed accounts without a name show the start of the address.
    await join(...[boss, writer, agent].map((who) => who.email).filter((email) => !rows.some(([who]) => who.email === email)));
    return (await listAgents(db)).map((row) => row.name);
  };
  expect(await named([[boss, "Bea Boss"]])).toEqual(["agent", "Bea Boss", "writer"]);
  expect(await named([[boss, "Sam"], [writer, "Sam"]])).toEqual(["agent", "Sam (boss@x.com)", "Sam (writer@x.com)"]);
});
