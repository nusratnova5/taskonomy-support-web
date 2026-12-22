import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getAgent } from "@/db/agents";
import { fileFor, type Viewer } from "@/db/attachments";
import { getDb } from "@/db/client";
import { getGuestTicket } from "@/db/tickets";
import { getSessionUser } from "@/lib/auth/session";
import { getFile } from "@/lib/files/storage";

const missing = () => new NextResponse("Not found", { status: 404 });

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return missing();
  const db = getDb();

  const token = request.nextUrl.searchParams.get("token");
  let viewer: Viewer | null = null;
  if (token) {
    const ticket = await getGuestTicket(db, token);
    if (ticket) viewer = { guestTicketId: ticket.id };
  } else {
    const user = await getSessionUser();
    if (user) {
      const agent = await getAgent(db, user.email);
      viewer = agent ? { agent } : { userId: user.id };
    }
  }
  const file = viewer && (await fileFor(db, id.data, viewer));
  if (!file) return missing();

  // Always downloaded, never shown inside this site.
  const disposition = `attachment; filename*=UTF-8''${encodeURIComponent(file.fileName)}`;
  const download = await getFile(file.id, disposition);
  if ("url" in download) return NextResponse.redirect(download.url);
  return new NextResponse(Buffer.from(download.bytes), {
    headers: { "Content-Type": file.contentType, "Content-Disposition": disposition, "Cache-Control": "private, no-store" },
  });
}
