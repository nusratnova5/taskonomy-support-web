import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/db/client";
import { getPicture } from "@/db/pictures";
import { getFile } from "@/lib/files/storage";

const missing = () => new NextResponse("Not found", { status: 404 });

/** Open to anyone, like the guides the pictures are in. Ticket files have other ids and are never found here. */
export async function GET(_: NextRequest, { params }: RouteContext<"/api/pictures/[id]">) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return missing();
  const picture = await getPicture(getDb(), id.data);
  if (!picture) return missing();
  const file = await getFile(picture.id, "inline");
  // The link to the bucket works for a minute, so it is asked for each time.
  if ("url" in file) return NextResponse.redirect(file.url, { headers: { "Cache-Control": "no-store" } });
  return new NextResponse(Buffer.from(file.bytes), {
    headers: { "Content-Type": picture.contentType, "Content-Disposition": "inline", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
