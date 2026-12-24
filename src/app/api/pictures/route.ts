/** A picture for a guide. Excluded from proxy.ts, like ticket files. */
import { NextResponse, type NextRequest } from "next/server";
import { getAgent } from "@/db/agents";
import { getDb } from "@/db/client";
import { addPicture, removePicture } from "@/db/pictures";
import { hit } from "@/db/rate-limit";
import { getSessionUser } from "@/lib/auth/session";
import { HOUR } from "@/lib/dates";
import { MAX_PICTURE_BYTES, PICTURE_TOO_BIG } from "@/lib/files/pictures";
import { sniff } from "@/lib/files/sniff";
import { putFile } from "@/lib/files/storage";
import { fail, isFromThisSite } from "@/lib/files/upload";

export async function POST(request: NextRequest) {
  if (!isFromThisSite(request)) return fail(403, "Not allowed.");
  const user = await getSessionUser();
  if (!user) return fail(401, "Sign in again.");
  const db = getDb();
  const agent = await getAgent(db, user.email);
  if (!agent?.pages.includes("content")) return fail(403, "Not allowed.");
  // Refuse before reading a body that is clearly too big.
  const length = Number(request.headers.get("content-length"));
  if (!length || length > MAX_PICTURE_BYTES + 64 * 1024) return fail(413, PICTURE_TOO_BIG);
  if (!(await hit(db, `picture:${user.id}`, 60, HOUR))) return fail(429, "Too many pictures. Try again later.");

  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || file.size === 0) return fail(400, "Choose a picture.");
  if (file.size > MAX_PICTURE_BYTES) return fail(413, PICTURE_TOO_BIG);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = sniff(bytes);
  if (!contentType?.startsWith("image/")) return fail(415, "Choose a PNG, JPEG, GIF or WebP picture.");

  const id = crypto.randomUUID();
  // The row first: a stored file without a row could never be found.
  await addPicture(db, { id, contentType, uploader: user.email });
  try {
    await putFile(id, bytes, contentType);
  } catch (error) {
    await removePicture(db, id);
    console.error("Could not store the picture", error);
    return fail(502, "The picture could not be saved. Please try again.");
  }
  return NextResponse.json({ url: `/api/pictures/${id}` });
}
