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

/** Messages are plain text: nothing typed by anyone is turned into HTML. */
export function Conversation({ messages, token }: { messages: Message[]; token?: string }) {
  const suffix = token ? `?token=${encodeURIComponent(token)}` : "";
  return (
    <ol className="space-y-4">
      {messages.map((message) => (
        <li key={message.id} className={`rounded-panel border p-4 ${message.internal ? "border-dashed border-brand" : "border-border"} ${message.authorKind === "agent" ? "bg-tint sm:mr-8" : "bg-surface sm:ml-8"}`}>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{message.authorName}</span>
            {message.internal && " · Internal note"} · {when(message.createdAt)}
          </p>
          <p className="mt-2 break-words whitespace-pre-wrap">{message.body}</p>
          {message.files.length > 0 && (
            <ul className="mt-2 text-sm break-all">
              {message.files.map((file) => (
                <li key={file.id}>
                  <a href={`/api/attachments/${file.id}${suffix}`} className="underline" download>{file.fileName}</a>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}
