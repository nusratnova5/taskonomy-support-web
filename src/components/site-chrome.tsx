"use client";

import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, ViewTransition, type ReactNode } from "react";

/** The team area has its own slim header and uses the whole window. */
const isTeam = (path: string) => path === "/team" || path.startsWith("/team/");

function PublicOnly({ children }: { children: ReactNode }) {
  return isTeam(usePathname()) ? null : children;
}

export function HideOnTeam({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={children}>
      <PublicOnly>{children}</PublicOnly>
    </Suspense>
  );
}

const PUBLIC = "mx-auto w-full max-w-7xl flex-1 px-4 pt-8 pb-16";

function Current({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [settled, setSettled] = useState(path);
  // Once the new page has been drawn, it counts as the one we are on.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSettled(path));
    return () => cancelAnimationFrame(frame);
  }, [path]);
  // A safety net for scrolling: on a new page, nothing left over from the last one may hold the page still.
  // An open dialog in a page already left would keep the whole document blocked, and the inbox's lock must not outlive the inbox.
  useEffect(() => {
    for (const dialog of document.querySelectorAll("dialog[open]")) (dialog as HTMLDialogElement).close();
    if (!isTeam(path)) document.documentElement.removeAttribute("data-inbox");
  }, [path]);
  return (
    <main id="main" className={isTeam(path) ? "flex w-full flex-1 flex-col" : PUBLIC}>
      {/* A short crossfade to another page; header and footer stay still. A change within a page, such as a filter or a like, must not fade all of it. */}
      <ViewTransition default={path === settled ? "none" : "page"}>{children}</ViewTransition>
    </main>
  );
}

export function Main({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<main id="main" className={PUBLIC}>{children}</main>}>
      <Current>{children}</Current>
    </Suspense>
  );
}
