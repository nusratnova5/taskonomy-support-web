import { Paperclip } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { layoutThread } from "@/lib/tickets/thread";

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

type Props = { messages: Message[]; viewer: "team" | "customer"; token?: string };

/** Messages are plain text: nothing typed by anyone is turned into HTML. */
export function Conversation({ messages, viewer, token }: Props) {
  const suffix = token ? `?token=${encodeURIComponent(token)}` : "";
  return (
    <ol className="flex flex-col text-[0.9375rem] leading-snug">
      {layoutThread(messages, viewer).map(({ message, mine, first, last, time }) => (
        <li key={message.id} className={first ? "mt-3" : "mt-0.5"}>
          {time && <p className="mb-2 text-center text-xs text-muted-foreground">{when(message.createdAt)}</p>}
          <div className={`flex items-end gap-2 ${mine ? "justify-end" : ""}`}>
            {!mine && (last ? <Avatar name={message.authorName} /> : <span className="w-7 shrink-0" />)}
            <div className={`flex max-w-[78%] min-w-0 flex-col ${mine ? "items-end" : "items-start"}`}>
              {/* Always read out; shown once at the top of a run. */}
              <span className={first && (!mine || message.internal) ? "mb-0.5 px-1 text-xs text-muted-foreground" : "sr-only"}>
                {message.authorName}
                {message.internal && " · Team note"}
              </span>
              <div
                title={when(message.createdAt)}
                className={`rounded-[1.125rem] px-3 py-2 break-words ${
                  message.internal
                    ? "border border-dashed border-warning bg-warning/15"
                    : mine
                      ? "bg-brand text-brand-foreground"
                      : "bg-muted"
                } ${mine ? `${first ? "" : "rounded-tr-md"} ${last ? "" : "rounded-br-md"}` : `${first ? "" : "rounded-tl-md"} ${last ? "" : "rounded-bl-md"}`}`}
              >
                <p className="whitespace-pre-wrap">{message.body}</p>
                {message.files.length > 0 && (
                  <ul className="mt-1.5 space-y-1 text-sm break-all">
                    {message.files.map((file) => (
                      <li key={file.id}>
                        <a href={`/api/attachments/${file.id}${suffix}`} className="inline-flex items-center gap-1 underline" download>
                          <Paperclip aria-hidden className="size-3.5 shrink-0" />
                          {file.fileName}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** A scrolling thread that starts, and stays, at the newest message without any script. */
export function ThreadScroll({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain" tabIndex={0} role="region" aria-label="Messages">
      {/* The spare space above, so a short thread sits at the top. */}
      <div className="mb-auto px-3 py-2">{children}</div>
    </div>
  );
}
