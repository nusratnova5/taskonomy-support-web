/** One ticket's conversation as a customer may read it. Team notes never leave this file. */
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { groupReplies } from "@/lib/forum/group";
import { publicName, type Author } from "@/lib/forum/public";
import type { Database } from "./client";
import { attachments, messageLikes, ticketMessages, users } from "./schema";
import { shown } from "./scope";

/** Every field here reaches the reader's browser: no addresses, no account IDs. */
export type Post = {
  id: number;
  by: "asker" | "member" | "team";
  /** Null, like the text, for a removed reply that only holds its place. */
  name: string | null;
  body: string | null;
  createdAt: Date;
  mine: boolean;
  likes: number;
  liked: boolean;
  fileCount: number;
  /** Empty for someone who may not open them. */
  files: { id: string; fileName: string }[];
  /** Who a deeper reply answers. Null directly under the question or an answer. */
  replyingTo: string | null;
};
type Group = { answer: Post; replies: Post[] };
/** `count` leaves out what the asker added: that is not an answer. `teamReplied` is whether there is help to rate. */
export type Thread = { question: Post; answers: Group[]; count: number; teamReplied: boolean };
export type ThreadSort = "latest" | "earliest";

const BY: Record<Author, Post["by"]> = { customer: "asker", member: "member", agent: "team" };
const GONE = "a removed reply";

/**
 * The caller has checked that this person may read the ticket. `shortNames` is for the public;
 * other customers' names are short for everyone.
 */
export async function loadThread(
  db: Database,
  ticketId: number,
  reader: { userId: string | null; files: boolean },
  { shortNames, sort }: { shortNames: boolean; sort: ThreadSort },
): Promise<Thread> {
  const rows = await db
    .select({
      id: ticketMessages.id,
      kind: ticketMessages.authorKind,
      authorId: ticketMessages.authorId,
      authorName: ticketMessages.authorName,
      body: ticketMessages.body,
      createdAt: ticketMessages.createdAt,
      parentId: ticketMessages.parentId,
      removedAt: ticketMessages.removedAt,
      shown: sql<boolean>`${shown()}`,
    })
    .from(ticketMessages)
    .where(and(eq(ticketMessages.ticketId, ticketId), eq(ticketMessages.internal, false)))
    .orderBy(asc(ticketMessages.id));
  const readable = rows.filter((row) => row.shown).map((row) => row.id);
  const [files, likes] = await Promise.all([
    readable.length
      ? db
          .select({ id: attachments.id, messageId: attachments.messageId, fileName: attachments.fileName })
          .from(attachments)
          .where(inArray(attachments.messageId, readable))
      : [],
    readable.length
      ? db
          .select({
            messageId: messageLikes.messageId,
            count: sql<number>`count(*)`.mapWith(Number),
            mine: sql<boolean>`coalesce(bool_or(${messageLikes.userId} = ${reader.userId}::uuid), false)`,
          })
          .from(messageLikes)
          .innerJoin(users, eq(messageLikes.userId, users.id))
          .where(and(inArray(messageLikes.messageId, readable), isNull(users.blockedAt)))
          .groupBy(messageLikes.messageId)
      : [],
  ]);

  // Newest first, so replies are looked at before what they answer: a blocked person's reply
  // holds its place only when something that stays was written under it.
  const kept = new Set<number>();
  const answered = new Set<number>();
  for (const row of rows.toReversed()) {
    if (!row.shown && !row.removedAt && !answered.has(row.id)) continue;
    kept.add(row.id);
    if (row.parentId !== null) answered.add(row.parentId);
  }

  const byId = new Map(rows.map((row) => [row.id, row]));
  const nameOf = (row: (typeof rows)[number]) => (shortNames || row.kind === "member" ? publicName(row.authorName, row.kind) : row.authorName);
  const replyingTo = (parentId: number | null) => {
    const parent = parentId === null ? undefined : byId.get(parentId);
    if (!parent) return null;
    if (!parent.shown) return GONE;
    return parent.parentId === null ? null : nameOf(parent);
  };
  const filesOf = Map.groupBy(files, (file) => file.messageId);
  const likesOf = new Map(likes.map((like) => [like.messageId, like]));
  const post = (row: (typeof rows)[number]): Post => {
    const own = filesOf.get(row.id) ?? [];
    const liked = likesOf.get(row.id);
    return {
      id: row.id,
      by: BY[row.kind],
      name: row.shown ? nameOf(row) : null,
      body: row.shown ? row.body : null,
      createdAt: row.createdAt,
      mine: reader.userId !== null && row.authorId === reader.userId,
      likes: liked?.count ?? 0,
      liked: liked?.mine ?? false,
      fileCount: own.length,
      files: reader.files ? own.map(({ id, fileName }) => ({ id, fileName })) : [],
      replyingTo: replyingTo(row.parentId),
    };
  };

  const [question, ...replies] = rows.filter((row) => kept.has(row.id));
  return {
    question: post(question),
    answers: groupReplies(replies, sort).map((group) => ({ answer: post(group.answer), replies: group.replies.map(post) })),
    count: replies.filter((row) => row.shown && row.kind !== "customer").length,
    teamReplied: replies.some((row) => row.shown && row.kind === "agent"),
  };
}
