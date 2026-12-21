import { Paperclip } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";

type Message = {
  id: number;
  authorKind: string;
  authorName: string;
  body: string;
  internal: boolean;
  createdAt: Date;
  files: { id: string; fileName: string }[];
};

export const when = (date: Date) =>
  date.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC", timeZoneName: "short" });

type Props = { messages: Message[]; token?: string };

/** Messages are plain text: nothing typed by anyone is turned into HTML. */
export function Conversation({ messages, token }: Props) {
  const suffix = token ? `?token=${encodeURIComponent(token)}` : "";
  return (
    <ol className="space-y-2.5">
      {messages.map((message) => (
        <li key={message.id} className={`rounded-2xl border p-3.5 shadow-sm ${message.internal ? "border-warning bg-warning/10" : "border-border bg-surface"}`}>
          <div className="flex items-center gap-2.5">
            <Avatar name={message.authorName} className="size-8 text-xs" />
            {/* The name gives way on a phone, never the "Team note" label. */}
            <p className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold">
              <span className="truncate">{message.authorName}</span>
              {message.internal && <span className="shrink-0 rounded-full bg-warning/20 px-2 py-0.5 text-[0.6875rem] font-semibold">Team note</span>}
            </p>
            <span className="shrink-0 text-xs text-muted-foreground">{when(message.createdAt)}</span>
          </div>
          <p className="mt-2.5 text-[0.9375rem] leading-relaxed break-words whitespace-pre-wrap">{message.body}</p>
          {message.files.length > 0 && (
            <ul className="mt-2.5 flex flex-wrap gap-1.5 text-xs">
              {message.files.map((file) => (
                <li key={file.id} className="min-w-0">
                  <a href={`/api/attachments/${file.id}${suffix}`} className="flex items-center gap-1 rounded-full border border-border px-2.5 py-1 break-all hover:bg-tint" download>
                    <Paperclip aria-hidden className="size-3.5 shrink-0" />
                    {file.fileName}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}

/** A scrolling thread that starts, and stays, at the newest message without any script. */
export function ThreadScroll({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain bg-background" tabIndex={0} role="region" aria-label="Messages">
      {/* The spare space above, so a short thread sits at the top. */}
      <div className="mb-auto px-4 py-3">{children}</div>
    </div>
  );
}
