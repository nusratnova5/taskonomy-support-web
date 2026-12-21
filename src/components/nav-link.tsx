"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

const style = "flex items-center gap-1.5 whitespace-nowrap rounded-control px-2.5 py-1.5 transition-colors duration-[120ms] hover:bg-tint";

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
