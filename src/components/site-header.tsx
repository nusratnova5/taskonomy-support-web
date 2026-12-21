import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AccountMenu } from "@/components/account-menu";
import { ThemeToggle } from "@/components/theme-toggle";

export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2" aria-label="Taskonomy Support home">
          <Image loading="eager" src="/brand/logo-black-sm.webp" alt="" width={130} height={28} className="hidden h-7 w-auto [.light_&]:block" />
          <Image loading="eager" src="/brand/logo-light-sm.webp" alt="" width={130} height={28} className="h-7 w-auto [.light_&]:hidden" />
          <span className="text-sm text-muted-foreground">Support</span>
        </Link>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm whitespace-nowrap" aria-label="Main">
          <Link href="/faq">FAQ</Link>
          <Link href="/changelog">What&apos;s new</Link>
          <Link href="/status">Status</Link>
          <a href="https://taskonomy.app/">taskonomy.app</a>
          <Suspense fallback={<Link href="/login">Sign in</Link>}>
            <AccountMenu />
          </Suspense>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
