/** Tells the team's pages that some chat changed. */
import { teamListStream } from "@/lib/chat/team-routes";

export const GET = (request: Request) => teamListStream(request);
