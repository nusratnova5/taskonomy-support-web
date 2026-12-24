"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Pulse } from "@/db/unread";
import { titleWithCount } from "@/lib/team/unread";

const EVERY = 30_000;

/**
 * How many tickets this person has not read, asked again while the page is open.
 * The number also goes in the browser tab, and the inbox re-reads itself when it has something new to show.
 * `server` is what the last render of the page found; null while that is not known.
 */
export function useUnread(server: Pulse | null): number {
  const router = useRouter();
  const inInbox = usePathname().startsWith("/team/inbox");
  const [last, setLast] = useState(server);
  const [count, setCount] = useState(server?.unread ?? 0);
  /** What the page on screen shows. */
  const shown = useRef(server?.stamp);

  // Every render of the page brings a new object, and is newer than the last answer.
  if (server !== last) {
    setLast(server);
    setCount(server?.unread ?? 0);
  }
  useEffect(() => {
    shown.current = server?.stamp;
  }, [server]);

  const known = server !== null;
  useEffect(() => {
    if (!known) return;
    const stop = new AbortController();
    const ask = async () => {
      try {
        const response = await fetch("/api/team/unread", { signal: stop.signal });
        // Signed out, or a passing fault: the page keeps what it has.
        if (!response.ok) return;
        const pulse: Pulse = await response.json();
        setCount(pulse.unread);
        // Left for later in a background tab: coming back asks again.
        if (!inInbox || document.visibilityState !== "visible" || pulse.stamp === shown.current) return;
        shown.current = pulse.stamp;
        router.refresh();
      } catch {
        // Offline, or the page is being left.
      }
    };
    const back = () => {
      if (document.visibilityState === "visible") void ask();
    };
    const timer = setInterval(ask, EVERY);
    document.addEventListener("visibilitychange", back);
    return () => {
      stop.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, [known, inInbox, router]);

  // Next writes the title again on every move, so the number is put back whenever it changes.
  useEffect(() => {
    const write = (n: number) => {
      const title = titleWithCount(document.title, n);
      if (title !== document.title) document.title = title;
    };
    write(count);
    const watch = new MutationObserver(() => write(count));
    watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => {
      watch.disconnect();
      write(0);
    };
  }, [count]);

  return count;
}
