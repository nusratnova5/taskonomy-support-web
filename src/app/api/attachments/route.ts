/** One file per request. Excluded from proxy.ts, which would cut bodies at 10 MB. */
import { NextResponse, type NextRequest } from "next/server";
import { addUpload, dropUnsent, removeUpload, unsentBytes } from "@/db/attachments";
import { getDb } from "@/db/client";
import { hit } from "@/db/rate-limit";
import { getSessionUser } from "@/lib/auth/session";
import { DAY, HOUR } from "@/lib/dates";
import { sniff } from "@/lib/files/sniff";
import { deleteFile, putFile } from "@/lib/files/storage";
import { MAX_FILE_BYTES } from "@/lib/tickets/rules";

const MAX_UNSENT_BYTES = 10 * MAX_FILE_BYTES;
const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest) {
  const site = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin).origin;
  if (request.headers.get("origin") !== site) return fail(403, "Not allowed.");
  const user = await getSessionUser();
  if (!user) return fail(401, "Sign in again.");
  // Refuse before reading a body that is clearly too big.
  const length = Number(request.headers.get("content-length"));
  if (!length || length > MAX_FILE_BYTES + 64 * 1024) return fail(413, "Files can be up to 10 MB.");
  const db = getDb();
  const allowed =
    (await hit(db, `upload:${user.id}`, 30, HOUR)) && (await hit(db, `upload-day:${user.id}`, 60, DAY));
  if (!allowed) return fail(429, "Too many files. Try again later.");

  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || file.size === 0) return fail(400, "Choose a file.");
  if (file.size > MAX_FILE_BYTES) return fail(413, "Files can be up to 10 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = sniff(bytes);
  if (!contentType) return fail(415, "Only images and PDF files.");

  // Housekeeping never blocks an upload.
  try {
    for (const key of await dropUnsent(db, new Date(Date.now() - DAY))) await deleteFile(key);
  } catch (error) {
    console.error("Could not remove old uploads", error);
  }
  if ((await unsentBytes(db, user.id)) + file.size > MAX_UNSENT_BYTES) {
    return fail(429, "Too many files waiting to be sent. Send or try again tomorrow.");
  }
  const id = crypto.randomUUID();
  const fileName = file.name.replace(/[\u0000-\u001f\u007f]/g, "").slice(-150) || "file";
  // The row first: a stored file without a row could never be found and removed.
  await addUpload(db, { id, uploader: user.id, fileName, contentType, size: file.size });
  try {
    await putFile(id, bytes, contentType);
  } catch (error) {
    await removeUpload(db, id);
    console.error("Could not store the file", error);
    return fail(502, "The file could not be saved. Please try again.");
  }
  return NextResponse.json({ id, name: fileName });
}
