import { Paperclip } from "lucide-react";

type Props = {
  files: { id: string; fileName: string }[];
  /** Added to each address, for readers whose link is their key. */
  suffix?: string;
  className: string;
};

/** The files sent with a message, each a download. */
export function FileLinks({ files, suffix = "", className }: Props) {
  if (files.length === 0) return null;
  return (
    <ul className={`flex flex-wrap gap-1.5 text-xs ${className}`}>
      {files.map((file) => (
        <li key={file.id} className="min-w-0">
          <a href={`/api/attachments/${file.id}${suffix}`} className="flex items-center gap-1 rounded-full border border-border px-2.5 py-1 break-all hover:bg-tint" download>
            <Paperclip aria-hidden className="size-3.5 shrink-0" />
            {file.fileName}
          </a>
        </li>
      ))}
    </ul>
  );
}
