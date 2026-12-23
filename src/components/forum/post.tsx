import { MessageSquare, Paperclip } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { iconButton } from "@/components/ui/styles";
import type { Post as PostData } from "@/db/thread";
import { ago } from "@/lib/tickets/display";
import { Like } from "./like";
import { PostMenu } from "./post-menu";
import { Reply, type ReplySettings } from "./reply";

export type PostContext = {
  now: Date;
  /** Set on the forum: likes and the menu. `signIn` is where a signed-out reader goes. */
  forum: { signIn: string | null; closed: boolean } | null;
  /** Null when this reader cannot reply. */
  reply: ReplySettings | null;
  /** Added to file addresses, for readers whose link is their key. */
  fileSuffix: string;
  /** The address that opens one reply. */
  linkTo: (replyId: number) => string;
};

/** Posts are plain text: nothing typed by anyone is turned into HTML or a link. */
export function PostBody({ body, files, fileCount, context }: Pick<PostData, "body" | "files" | "fileCount"> & { context: PostContext }) {
  return (
    <>
      <p className="text-base leading-relaxed break-words whitespace-pre-wrap">{body}</p>
      {files.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5 text-xs">
          {files.map((file) => (
            <li key={file.id} className="min-w-0">
              <a href={`/api/attachments/${file.id}${context.fileSuffix}`} className="flex items-center gap-1 rounded-full border border-border px-2.5 py-1 break-all hover:bg-tint" download>
                <Paperclip aria-hidden className="size-3.5 shrink-0" />
                {file.fileName}
              </a>
            </li>
          ))}
        </ul>
      )}
      {fileCount > files.length && context.forum?.signIn && (
        <Link href={context.forum.signIn} className="mt-3 inline-flex items-center gap-1 text-sm text-brand underline">
          <Paperclip aria-hidden className="size-3.5" />
          Sign in to open {fileCount} {fileCount === 1 ? "file" : "files"}
        </Link>
      )}
    </>
  );
}

export function Post({ post, context }: { post: PostData; context: PostContext }) {
  if (post.body === null || post.name === null) return <p className="text-sm text-muted-foreground italic">Reply removed</p>;
  const { forum, reply } = context;
  const hasRow = forum || reply;
  return (
    <article aria-label={`Reply by ${post.name}`}>
      <div className="flex items-center gap-2.5">
        <Avatar name={post.name} className="size-8 text-xs" />
        <p className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="min-w-0 font-semibold break-words">{post.name}</span>
          {post.by === "team" && <Badge tone="brand">Taskonomy team</Badge>}
          {post.by === "asker" && <Badge>Asked this</Badge>}
          <time dateTime={post.createdAt.toISOString()} className="text-muted-foreground">{ago(post.createdAt, context.now)}</time>
        </p>
        {forum && <PostMenu messageId={post.id} name={post.name} href={context.linkTo(post.id)} removable={post.mine && post.by !== "team"} />}
      </div>
      {post.replyingTo && <p className="mt-2 text-sm text-muted-foreground">Replying to {post.replyingTo}</p>}
      <div className="mt-2.5">
        <PostBody body={post.body} files={post.files} fileCount={post.fileCount} context={context} />
      </div>
      {hasRow && (
        <div className="-ml-2 mt-2 flex flex-wrap items-center gap-1 empty:hidden">
          {forum && <Like key={`${post.likes}-${post.liked}`} messageId={post.id} likes={post.likes} liked={post.liked} mine={post.mine} signIn={forum.signIn} />}
          {reply && <Reply {...reply} to={{ id: post.id, name: post.name }} />}
          {!reply && forum?.signIn && !forum.closed && (
            <Link href={forum.signIn} aria-label={`Sign in to reply to ${post.name}`} data-tip="Sign in to reply" className={iconButton}>
              <MessageSquare aria-hidden className="size-4" />
            </Link>
          )}
        </div>
      )}
    </article>
  );
}
