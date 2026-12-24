"use client";

import { useEffect } from "react";
import { markTicketRead } from "@/app/team/actions";

/** Marks the open ticket read once it is on screen. In a background tab it waits until someone looks. */
export function MarkRead({ id, upTo }: { id: number; upTo: number }) {
  useEffect(() => {
    let sent = false;
    const send = () => {
      if (sent || document.visibilityState !== "visible") return;
      sent = true;
      // A failure only leaves the ticket unread, so nobody needs to be told; looking again retries.
      markTicketRead(id, upTo).catch(() => void (sent = false));
    };
    send();
    document.addEventListener("visibilitychange", send);
    return () => document.removeEventListener("visibilitychange", send);
  }, [id, upTo]);
  return null;
}
