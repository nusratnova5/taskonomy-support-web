import { asc, eq } from "drizzle-orm";
import type { Database } from "@/db/client";
import { attachments } from "@/db/schema";
import { sniff } from "@/lib/files/sniff";
import { getFile } from "@/lib/files/storage";

/** A picture carried inside the email itself, so it shows without the reader signing in. */
export type Inline = { cid: string; name: string; bytes: Buffer; contentType: string };
/** The files of one message: pictures to show, and the names of everything else. */
export type MessageFiles = { images: Inline[]; others: string[] };

const SHOWN = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);
const MAX_EACH = 2 * 1024 * 1024;
const MAX_TOTAL = 5 * 1024 * 1024;
const MAX_COUNT = 4;

async function read(id: string): Promise<Uint8Array> {
  const file = await getFile(id, "inline");
  if ("bytes" in file) return file.bytes;
  const response = await fetch(file.url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`Storage answered ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

/**
 * What a reply carries. Only PNG, JPEG, GIF and WebP are shown, and only when the file itself is that kind of picture,
 * not just named like one. Anything too big, too many, or unreadable is listed by name, and never stops the email.
 */
export async function messageFiles(db: Database, messageId: number): Promise<MessageFiles> {
  const rows = await db
    .select({ id: attachments.id, name: attachments.fileName, type: attachments.contentType, size: attachments.size })
    .from(attachments)
    .where(eq(attachments.messageId, messageId))
    .orderBy(asc(attachments.createdAt), asc(attachments.id));
  const result: MessageFiles = { images: [], others: [] };
  let total = 0;
  for (const row of rows) {
    const name = row.name.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 120) || "file";
    if (!SHOWN.has(row.type) || row.size > MAX_EACH || result.images.length >= MAX_COUNT || total + row.size > MAX_TOTAL) {
      result.others.push(name);
      continue;
    }
    try {
      const bytes = Buffer.from(await read(row.id));
      const kind = sniff(bytes);
      if (kind !== row.type || bytes.length > MAX_EACH) throw new Error("Not the picture it says it is");
      total += bytes.length;
      result.images.push({ cid: `${row.id}@taskonomy.app`, name, bytes, contentType: kind });
    } catch (error) {
      console.error(`Email: could not attach picture ${row.id}`, error instanceof Error ? error.message : error);
      result.others.push(name);
    }
  }
  return result;
}
