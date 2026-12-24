import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AccountMenu, SignIn } from "@/components/account-menu";
import { Topics } from "@/components/docs/topics-menu";
import { GetHelp } from "@/components/get-help";
import { MobileMenu } from "@/components/mobile-menu";
import { NavLink } from "@/components/nav-link";
import { SearchPanel } from "@/components/search/search-panel";
import { ThemeButton, ThemeToggle } from "@/components/theme-toggle";
import { HelpLink, TicketsLink } from "@/components/tickets-link";

/** Set apart from the links to read: who is here, and how to reach us. */
async function Known({ inline }: { inline: boolean }) {
  // Without this, Next also looks up the person while it prepares the page ahead of a visit.
  await connection();
  return (
    <>
      <TicketsLink />
      <AccountMenu inline={inline} />
      <HelpLink inline={inline} />
    </>
  );
}

/** A visitor's links until we know who it is, so most people see nothing change. */
function Person({ inline = false }: { inline?: boolean }) {
  return (
    <Suspense fallback={<><SignIn /><GetHelp full={inline} /></>}>
      <Known inline={inline} />
    </Suspense>
  );
}

/** Left: the logo. Middle: what to read. Right: search, then the person. See docs/design-system.md. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background text-sm" style={{ viewTransitionName: "site-header" }}>
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        {/* The two sides share the space equally, so the menu stays in the middle whatever they hold. */}
        <div className="flex flex-1">
          {/* One shape behind it all on hover: the logo and "Support" are one link. Grey, as green is for the menu. */}
          <Link href="/" className="-mx-2 flex items-center gap-2 rounded-control px-2 py-1 transition-colors duration-[120ms] hover:bg-muted" aria-label="Taskonomy Support home">
            <span className="flex size-8 items-center justify-center rounded-control bg-brand">
              <Image loading="eager" src="/brand/mark.webp" alt="" width={20} height={20} className="size-5 brightness-0 invert [html:not(.light)_&]:invert-0" />
            </span>
            <Image loading="eager" src="/brand/logo-black-sm.webp" alt="" width={116} height={28} className="hidden h-6 w-auto [.light_&]:block" />
            <Image loading="eager" src="/brand/logo-light-sm.webp" alt="" width={116} height={28} className="h-6 w-auto [.light_&]:hidden" />
            <span className="border-l border-border pl-2 text-muted-foreground max-[22rem]:hidden">Support</span>
          </Link>
        </div>
        {/* Away from the logo, so "Support" does not read as the first link. */}
        <nav aria-label="Main" className="relative hidden items-center gap-1 lg:flex">
          {/* Looks the same until the topics are here, so nothing moves. */}
          <Suspense fallback={<NavLink href="/docs">Guides</NavLink>}>
            <Topics />
          </Suspense>
          <NavLink href="/faq">FAQ</NavLink>
          <NavLink href="/community">Community</NavLink>
        </nav>
        <div className="flex items-center justify-end gap-2 lg:flex-1">
          <SearchPanel />
          <div className="hidden items-center gap-2 lg:flex">
            <ThemeButton />
            <Person />
          </div>
          <div className="lg:hidden">
            <MobileMenu>
              <nav aria-label="Main" className="flex flex-col gap-1">
                <NavLink href="/docs">Guides</NavLink>
                <NavLink href="/faq">FAQ</NavLink>
                <NavLink href="/community">Community</NavLink>
              </nav>
              <div className="flex flex-col gap-1 border-t border-border pt-2">
                <Person inline />
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2 pl-3 text-muted-foreground">
                Theme
                <ThemeToggle />
              </div>
            </MobileMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
