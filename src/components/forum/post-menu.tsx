"use client";

import { ask } from "@/components/ui/ask";
import { Ellipsis } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import { removeMyReply } from "@/app/community/actions";
import { Menu } from "@/components/ui/menu";
import { iconButton } from "@/components/ui/styles";

type Props = { messageId: number; name: string; /** The address of this reply. */ href: string; removable: boolean };

export function PostMenu({ messageId, name, href, removable }: Props) {
  const [state, run, busy] = useActionState(removeMyReply, {});
  const [copied, setCopied] = useState("");

  async function pick(value: string) {
    if (value === "copy") {
      try {
        await navigator.clipboard.writeText(new URL(href, location.origin).href);
        setCopied("Link copied.");
      } catch {
        setCopied("The link could not be copied.");
      }
      return;
    }
    if (!(await ask("Remove your reply? This cannot be undone.", { yes: "Remove", danger: true }))) return;
    const data = new FormData();
    data.set("messageId", String(messageId));
    startTransition(() => run(data));
  }

  const items = [{ value: "copy", label: "Copy link" }, ...(removable ? [{ value: "remove", label: "Remove" }] : [])];
  return (
    <div className="relative flex shrink-0 items-center gap-2">
      <span role="status" className="text-xs text-muted-foreground">{copied}</span>
      {state.error && <span role="alert" className="text-xs text-danger">{state.error}</span>}
      <Menu
        label={`More for the reply by ${name}`}
        items={items}
        onPick={pick}
        disabled={busy}
        tip="More"
        tipSide="end"
        panel="top-full right-0 w-36"
        className={iconButton}
        trigger={<Ellipsis aria-hidden className="size-4.5" />}
      />
    </div>
  );
}
