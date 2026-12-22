"use client";

import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { buttonClass } from "@/components/ui/button";

/** Keeps the team's pages current while a chat changes, and shows a browser alert when one needs the team. */
export function ChatAlerts() {
  const router = useRouter();
  useEffect(() => {
    const source = new EventSource("/api/chat/team-stream");
    let timer: ReturnType<typeof setTimeout> | undefined;
    source.addEventListener("chat", (event) => {
      const { kind } = JSON.parse((event as MessageEvent<string>).data) as { kind: string };
      if (kind === "handoff" && "Notification" in window && Notification.permission === "granted") {
        new Notification("A chat needs the team", { body: "Open Chats to answer it.", tag: "chat-handoff" });
      }
      // Several events in a row refresh once.
      clearTimeout(timer);
      timer = setTimeout(() => {
        router.refresh();
      }, 400);
    });
    return () => {
      clearTimeout(timer);
      source.close();
    };
  }, [router]);
  return null;
}

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const permission = (): NotificationPermission | "unsupported" => ("Notification" in window ? Notification.permission : "unsupported");

/** Browsers only allow alerts after a click. */
export function AlertsButton() {
  const state = useSyncExternalStore(subscribe, permission, () => "unsupported" as const);
  if (state !== "default") return null;
  return (
    <button type="button" onClick={() => Notification.requestPermission().then(() => listeners.forEach((listener) => listener()))} className={buttonClass("secondary", false, "sm")}>
      <Bell aria-hidden className="size-3.5" /> Turn on chat alerts
    </button>
  );
}
