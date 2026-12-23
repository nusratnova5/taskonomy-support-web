"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

/** 40px tall in the header, 44px in the menu of a small screen. */
const style = "flex h-10 items-center whitespace-nowrap rounded-control px-3 transition-colors duration-[120ms] hover:bg-tint max-lg:h-11";

function Current({ href, children }: { href: string; children: ReactNode }) {
  const path = usePathname();
  const current = path === href || path.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={current ? "page" : undefined} className={`${style} ${current ? "bg-tint text-brand" : ""}`}>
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
