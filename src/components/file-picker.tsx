"use client";

import { useState, type ChangeEvent } from "react";

type Uploaded = { id: string; name: string };
const MAX_FILES = 5;
const MAX_BYTES = 10 * 1024 * 1024;

/** Uploads at once; the form then sends only the ids. */
export function FilePicker() {
  const [files, setFiles] = useState<Uploaded[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function add(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const picked = [...(input.files ?? [])];
    input.value = "";
    setMessage("");
    if (files.length + picked.length > MAX_FILES) return setMessage("Attach up to 5 files.");
    if (picked.some((file) => file.size > MAX_BYTES)) return setMessage("Files can be up to 10 MB.");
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

  return (
    <div>
      <label className="block rounded-field border border-dashed border-input p-4 transition-colors duration-[120ms] hover:bg-tint">
        Files (images or PDF, up to 5, 10 MB each)
        <input type="file" multiple accept="image/png,image/jpeg,image/gif,image/webp,application/pdf" disabled={busy} onChange={add} className="mt-2 block w-full text-sm file:mr-3 file:rounded-control file:border-0 file:bg-tint file:px-3 file:py-1.5 file:font-medium file:text-brand" />
      </label>
      <p role="status" className="text-sm text-muted-foreground">{busy ? "Uploading…" : ""}</p>
      {/* The form refuses to send while this is here. */}
      {busy && <span data-uploading hidden />}
      {message && <p role="alert" className="text-sm text-danger">{message}</p>}
      <ul className="text-sm">
        {files.map((file) => (
          <li key={file.id} className="flex gap-3 break-all">
            <input type="hidden" name="file" value={file.id} />
            {file.name}
            <button type="button" className="underline" onClick={() => setFiles((list) => list.filter((f) => f.id !== file.id))}>
              Remove <span className="sr-only">{file.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
