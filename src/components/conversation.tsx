import type { ReactNode } from "react";
import { removeCustomerReply } from "@/app/team/actions";
import { ActionForm } from "@/components/action-form";
import { FileLinks } from "@/components/file-links";
import { ReplyToButton } from "@/components/inbox/reply-target";
import { LocalTime } from "@/components/local-time";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

type Message = {
  id: number;
  authorKind: "customer" | "agent" | "member";
  authorName: string;
  body: string;
  internal: boolean;
  parentId: number | null;
  removedAt: Date | null;
  createdAt: Date;
  likes: number;
  files: { id: string; fileName: string }[];
};

/**
 * Everything on a ticket in the order it was written, for the team: notes and removed replies too.
 * Messages are plain text: nothing typed by anyone is turned into HTML.
 */
export function Conversation({ messages, isPublic }: { messages: Message[]; isPublic: boolean }) {
  const names = new Map(messages.map((message) => [message.id, message.authorName]));
  return (
    <ol className="space-y-3">
      {messages.map((message, index) => (
        <li key={message.id} className={`rounded-panel border p-4 shadow-sm ${message.internal ? "border-warning bg-warning/10" : message.removedAt ? "border-dashed border-border bg-muted" : "border-border bg-surface"}`}>
          <div className="flex items-center gap-3">
            <Avatar name={message.authorName} className="size-8 text-xs" />
            {/* On a phone the date moves under the name when labels need the room. */}
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold">
                <span className="max-w-full truncate">{message.authorName}</span>
                {message.internal && <span className="shrink-0 rounded-full bg-warning/20 px-2 py-1 text-xs font-semibold">Team note</span>}
                {message.authorKind === "agent" && !message.internal && <Badge tone="brand">Team</Badge>}
                {message.authorKind === "member" && <Badge>Community</Badge>}
                {message.removedAt && <Badge tone="danger">Removed</Badge>}
              </p>
              <span className="shrink-0 text-xs text-muted-foreground"><LocalTime iso={message.createdAt.toISOString()} /></span>
            </div>
          </div>
          {message.parentId !== null && <p className="mt-2 text-sm break-words text-muted-foreground">Replying to {names.get(message.parentId) ?? "an earlier reply"}</p>}
          <p className={`mt-3 text-base leading-relaxed break-words whitespace-pre-wrap ${message.removedAt ? "text-muted-foreground" : ""}`}>{message.body}</p>
          <FileLinks files={message.files} className="mt-3" />
          {isPublic && !message.internal && !message.removedAt && (
            <div className="-ml-3 mt-2 flex flex-wrap items-center gap-1 empty:hidden">
              {/* In the community each reply can have its own answers. Elsewhere there is one box, at the end. */}
              {index > 0 && <ReplyToButton id={message.id} name={message.authorName} />}
              {/* The question itself stays: the ticket is made private instead. */}
              {index > 0 && message.authorKind !== "agent" && (
                <ActionForm inline danger action={removeCustomerReply} submit={`Remove the reply by ${message.authorName}`} confirm="Remove this reply from the community page? Its place will say “Reply removed”. This cannot be undone.">
                  <input type="hidden" name="messageId" value={message.id} />
                </ActionForm>
              )}
              {message.likes > 0 && <span className="ml-auto text-xs text-muted-foreground">{message.likes} {message.likes === 1 ? "like" : "likes"}</span>}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

/** A scrolling thread that starts, and stays, at the newest message without any script. */
export function ThreadScroll({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain bg-background" tabIndex={0} role="region" aria-label="Messages">
      {/* The spare space above, so a short thread sits at the top. */}
      <div className="mb-auto px-4 py-3">{children}</div>
    </div>
  );
}
