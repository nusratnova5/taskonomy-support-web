"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

/** The team area has its own slim header and uses the whole window. */
const isTeam = (path: string) => path === "/admin" || path.startsWith("/admin/");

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

const PUBLIC = "mx-auto w-full max-w-6xl flex-1 px-4 py-10";

function Current({ children }: { children: ReactNode }) {
  return (
    <main id="main" className={isTeam(usePathname()) ? "flex w-full flex-1 flex-col" : PUBLIC}>
      {children}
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
