"use client";

import { useEffect } from "react";

/**
 * Marks the page as the inbox while it is on screen, so the page itself stops scrolling (the panes scroll inside).
 * Done here and not with `html:has(...)`: a page already left stays hidden in the document, and would keep the lock on every page after it.
 */
export function InboxPageLock() {
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-inbox", "");
    return () => root.removeAttribute("data-inbox");
  }, []);
  return null;
}
