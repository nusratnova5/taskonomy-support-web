import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AccountMenu } from "@/components/account-menu";
import { MobileMenu } from "@/components/mobile-menu";
import { NavLink } from "@/components/nav-link";
import { SearchPanel } from "@/components/search/search-panel";
import { StatusDot } from "@/components/status-dot";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonClass } from "@/components/ui/button";

function Links() {
  return (
    <>
      <NavLink href="/faq">FAQ</NavLink>
      <NavLink href="/changelog">What&apos;s new</NavLink>
      <NavLink href="/status">
        Status
        <Suspense>
          <StatusDot />
        </Suspense>
      </NavLink>
    </>
  );
}

function Account() {
  return (
    <Suspense fallback={<Link href="/login" className="px-2.5 py-1.5">Sign in</Link>}>
      <AccountMenu />
    </Suspense>
  );
}

const open = (
  <a href="https://dash.taskonomy.app/" className={`${buttonClass()} whitespace-nowrap`}>Open Taskonomy</a>
);

export function SiteHeader() {
  return (
    <header className="relative border-b border-border text-sm">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 rounded-control" aria-label="Taskonomy Support home">
          <span className="flex size-8 items-center justify-center rounded-control bg-brand">
            <Image loading="eager" src="/brand/mark.webp" alt="" width={20} height={20} className="size-5 brightness-0 invert [html:not(.light)_&]:invert-0" />
          </span>
          <Image loading="eager" src="/brand/logo-black-sm.webp" alt="" width={116} height={28} className="hidden h-6 w-auto [.light_&]:block" />
          <Image loading="eager" src="/brand/logo-light-sm.webp" alt="" width={116} height={28} className="h-6 w-auto [.light_&]:hidden" />
          <span className="hidden border-l border-border pl-2 text-muted-foreground sm:inline">Support</span>
        </Link>
        <nav aria-label="Main" className="ml-4 hidden items-center gap-1 lg:flex">
          <Links />
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <SearchPanel />
          <div className="hidden items-center gap-2 lg:flex">
            <ThemeToggle />
            <Account />
            {open}
          </div>
          <div className="lg:hidden">
            <MobileMenu>
              <nav aria-label="Main" className="flex flex-col gap-1">
                <Links />
                <Account />
              </nav>
              <ThemeToggle />
              {open}
            </MobileMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
