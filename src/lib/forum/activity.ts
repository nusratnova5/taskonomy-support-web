import type { ForumRow } from "@/db/forum";
import { ago } from "@/lib/tickets/display";

/** What happened last on a question, in one line: "Nusrat N. answered 2 days ago in Workspace". */
export function activityLine({ askedBy, createdAt, topic, answered, replied }: Pick<ForumRow, "askedBy" | "createdAt" | "topic" | "answered" | "replied">, now: Date): string {
  const line =
    answered && (!replied || answered.at >= replied.at) ? `${answered.name} answered ${ago(answered.at, now)}`
    : replied ? `${replied.name} replied ${ago(replied.at, now)}`
    : `Asked by ${askedBy} ${ago(createdAt, now)}`;
  return topic ? `${line} in ${topic}` : line;
}
