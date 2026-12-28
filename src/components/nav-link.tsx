"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

/** 40px tall in the header, 44px in the menu of a small screen. The page you are on is green, with a line under it in the header. */
const style = "relative flex h-10 items-center whitespace-nowrap rounded-control px-3 transition-colors duration-[120ms] hover:bg-tint lg:font-medium lg:text-muted-foreground lg:hover:text-foreground max-lg:h-11";

function Current({ href, children }: { href: string; children: ReactNode }) {
  const path = usePathname();
  const current = path === href || path.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={current ? "page" : undefined} className={`${style} ${current ? "font-medium text-brand! after:absolute after:inset-x-3 after:-bottom-3 after:h-0.5 after:bg-brand max-lg:after:hidden" : ""}`}>
      {children}
    </Link>
  );
}

export function NavLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Suspense fallback={<Link href={href} className={style}>{children}</Link>}>
      <Current href={href}>{children}</Current>
    </Suspense>
  );
}
