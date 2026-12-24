"use client";

import { Check, Paperclip, X } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { buttonClass } from "@/components/ui/button";
import { FILE_TOO_BIG, MAX_FILE_BYTES, MAX_FILES, TOO_MANY_FILES } from "@/lib/tickets/rules";

type Uploaded = { id: string; name: string };
const ACCEPT = "image/png,image/jpeg,image/gif,image/webp,application/pdf";

/** Uploads at once; the form then sends only the ids. `compact` is a paperclip button, for the reply box. */
export function FilePicker({ compact = false }: { compact?: boolean }) {
  const [files, setFiles] = useState<Uploaded[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function add(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const picked = [...(input.files ?? [])];
    input.value = "";
    setMessage("");
    if (files.length + picked.length > MAX_FILES) return setMessage(TOO_MANY_FILES);
    if (picked.some((file) => file.size > MAX_FILE_BYTES)) return setMessage(FILE_TOO_BIG);
    setBusy(true);
    try {
      for (const file of picked) {
        const data = new FormData();
        data.set("file", file);
        const response = await fetch("/api/attachments", { method: "POST", body: data });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) return setMessage(result.error ?? "Upload failed.");
        setFiles((list) => [...list, result]);
      }
    } catch {
      setMessage("Upload failed. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  const remove = (id: string) => setFiles((list) => list.filter((file) => file.id !== id));

  if (compact) {
    return (
      <div className="flex shrink-0 flex-col items-start gap-1">
        {files.length > 0 && (
          <ul className="flex max-w-40 flex-col gap-1 text-xs">
            {files.map((file) => (
              <li key={file.id} className="flex items-center gap-1 rounded-full bg-muted px-2 py-1">
                <input type="hidden" name="file" value={file.id} />
                <span className="truncate">{file.name}</span>
                <button type="button" aria-label={`Remove ${file.name}`} onClick={() => remove(file.id)} className="rounded-full">
                  <X aria-hidden className="size-3" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {message && <p role="alert" className="max-w-40 text-xs text-danger">{message}</p>}
        <p role="status" className="sr-only">{busy ? "Uploading…" : ""}</p>
        {busy && <span data-uploading hidden />}
        <label data-tip="Attach images or PDF, up to 10 MB" data-tip-side="top-start" className={`flex size-9 cursor-pointer items-center justify-center rounded-full text-brand hover:bg-tint focus-within:outline-2 focus-within:outline-ring ${busy ? "animate-pulse" : ""}`}>
          <Paperclip aria-hidden className="size-4.5" />
          <span className="sr-only">Attach files</span>
          <input type="file" multiple accept={ACCEPT} disabled={busy} onChange={add} className="sr-only" />
        </label>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-3 rounded-field border border-dashed border-input p-4">
      <p className="text-sm font-medium">
        Pictures or PDFs (optional)
        <span className="mt-1 block text-sm font-normal text-muted-foreground">A picture of the problem helps. Up to {MAX_FILES} files, 10 MB each.</span>
      </p>
      {/* The browser's own control says "No file chosen" after each upload, as if it had failed. This lists what was added. */}
      {files.length > 0 && (
        <ul className="space-y-2 text-sm">
          {files.map((file) => (
            <li key={file.id} className="flex items-center gap-3">
              <input type="hidden" name="file" value={file.id} />
              <Check aria-hidden className="size-4 shrink-0 text-brand" />
              <span className="min-w-0 break-all">{file.name}</span>
              <button type="button" className="shrink-0 py-1 underline" onClick={() => remove(file.id)}>
                Remove <span className="sr-only">{file.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {files.length < MAX_FILES && (
        <label className={`${buttonClass("secondary", false, "sm")} cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring`}>
          <Paperclip aria-hidden className="size-4" /> {files.length ? "Add another file" : "Choose files"}
          <input type="file" multiple accept={ACCEPT} disabled={busy} onChange={add} className="sr-only" />
        </label>
      )}
      <p role="status" className="text-sm text-muted-foreground empty:hidden">{busy ? "Uploading…" : ""}</p>
      {/* The form refuses to send while this is here. */}
      {busy && <span data-uploading hidden />}
      {message && <p role="alert" className="text-sm text-danger">{message}</p>}
    </div>
  );
}
