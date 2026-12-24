"use client";

import { Bold, Heading2, ImagePlus, Link2, List, ListOrdered } from "lucide-react";
import { useId, useRef, useState, type ChangeEvent } from "react";
import { field } from "@/components/form-styles";
import { iconButton } from "@/components/ui/styles";
import { mark, withPicture, type Mark } from "@/lib/content/marks";
import { MAX_PICTURE_BYTES, PICTURE_TOO_BIG } from "@/lib/files/pictures";

const TOOLS: { kind: Mark; label: string; icon: typeof Bold }[] = [
  { kind: "heading", label: "Heading", icon: Heading2 },
  { kind: "bold", label: "Bold", icon: Bold },
  { kind: "list", label: "List", icon: List },
  { kind: "steps", label: "Numbered steps", icon: ListOrdered },
  { kind: "link", label: "Link", icon: Link2 },
];

type Props = { name: string; label: string; value?: string; rows: number; maxLength?: number; pictures?: boolean };

/** A text box with buttons for headings, lists and pictures, so nobody has to know Markdown. */
export function TextEditor({ name, label, value, rows, maxLength, pictures = false }: Props) {
  const id = useId();
  const box = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function change(edit: (now: { text: string; from: number; to: number }) => { text: string; from: number; to: number }) {
    const area = box.current;
    if (!area) return;
    const next = edit({ text: area.value, from: area.selectionStart, to: area.selectionEnd });
    area.value = next.text;
    area.focus();
    area.setSelectionRange(next.from, next.to);
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setMessage("");
    if (file.size > MAX_PICTURE_BYTES) return setMessage(PICTURE_TOO_BIG);
    setBusy(true);
    try {
      const data = new FormData();
      data.set("file", file);
      const response = await fetch("/api/pictures", { method: "POST", body: data });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) return setMessage(result.error ?? "The picture could not be added.");
      change((now) => withPicture(now, result.url));
    } catch {
      setMessage("The picture could not be added. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <div role="group" aria-label="Formatting" className="mt-2 flex flex-wrap items-center gap-1">
        {TOOLS.map(({ kind, label, icon: Icon }) => (
          <button key={kind} type="button" aria-label={label} data-tip={label} onClick={() => change((now) => mark(kind, now))} className={iconButton}>
            <Icon aria-hidden className="size-4" />
          </button>
        ))}
        {pictures && (
          <label data-tip="Add a picture, up to 5 MB" className={`${iconButton} cursor-pointer focus-within:outline-2 focus-within:outline-ring`}>
            <ImagePlus aria-hidden className="size-4" />
            <span className="sr-only">Add a picture</span>
            <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" disabled={busy} onChange={upload} className="sr-only" />
          </label>
        )}
        {/* The form refuses to save while this is here. */}
        {busy && <span data-uploading hidden />}
        <span role="status" className="text-sm text-muted-foreground">{busy ? "Adding the picture…" : ""}</span>
      </div>
      {message && <p role="alert" className="text-sm text-danger">{message}</p>}
      <textarea ref={box} id={id} name={name} required rows={rows} maxLength={maxLength} defaultValue={value} className={field} />
      <p className="mt-2 text-sm text-muted-foreground">Select some text, then a button above. The marks it adds, such as ** or ##, do not show on the site.</p>
    </div>
  );
}
