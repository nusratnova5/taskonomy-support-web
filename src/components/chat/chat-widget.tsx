"use client";

import { MessageCircle, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { sendChatMessage } from "@/app/chat/actions";
import { Composer } from "@/components/composer";
import { iconButton } from "@/components/ui/styles";
import type { FormState } from "@/lib/form";
import { ContactForm } from "./contact-form";
import { Thread, useChatStream } from "./thread";

/** Whether the panel is open, remembered for this tab. */
const KEY = "chat-open";
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const read = () => {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};
function save(open: boolean) {
  try {
    sessionStorage.setItem(KEY, open ? "1" : "0");
  } catch {
    // Without storage the choice lasts until the page is reloaded.
  }
  listeners.forEach((listener) => listener());
}

export function ChatWidget() {
  const open = useSyncExternalStore(subscribe, read, () => false);
  const [epoch, setEpoch] = useState(0);
  const { lines, state } = useChatStream(open, epoch);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    started.current = state !== null;
  }, [state]);

  useEffect(() => {
    if (open) panel.current?.querySelector("textarea")?.focus();
  }, [open]);

  const close = useCallback(() => {
    save(false);
    button.current?.focus();
  }, []);

  // A visitor's first message gives them a cookie, so the stream is opened again to follow their chat.
  const send = useCallback(async (previous: FormState, data: FormData) => {
    const result = await sendChatMessage(previous, data);
    if (!result.error && !started.current) setEpoch((n) => n + 1);
    return result;
  }, []);

  const keys = (event: KeyboardEvent) => {
    if (event.key === "Escape") close();
  };

  if (!open) {
    return (
      <button
        ref={button}
        type="button"
        onClick={() => save(true)}
        aria-label="Chat with us"
        data-tip="Chat with us"
        data-tip-side="left"
        className="fixed right-4 bottom-4 z-40 flex size-14 items-center justify-center rounded-full bg-brand text-brand-foreground shadow-lg transition hover:brightness-110 active:scale-95"
      >
        <MessageCircle aria-hidden className="size-6" />
      </button>
    );
  }

  return (
    <div
      ref={panel}
      role="dialog"
      aria-label="Chat with Taskonomy support"
      onKeyDown={keys}
      className="fixed inset-x-2 bottom-2 z-40 flex h-[min(34rem,80dvh)] flex-col overflow-hidden rounded-panel border border-border bg-surface shadow-lg sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-96"
    >
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Taskonomy support</p>
          <p className="text-xs text-muted-foreground">Replies come from an AI assistant until the team joins.</p>
        </div>
        <button type="button" onClick={close} aria-label="Close chat" data-tip="Close" data-tip-side="bottom-end" className={iconButton}>
          <X aria-hidden className="size-4" />
        </button>
      </div>
      <Thread lines={lines} />
      {state && !state.hasEmail && (state.status === "waiting_team" || state.status === "team") && <ContactForm />}
      <div className="border-t border-border p-2">
        <Composer action={send} hidden={{}} label="Your message" placeholder="Write a message" send="Send message" />
      </div>
    </div>
  );
}
