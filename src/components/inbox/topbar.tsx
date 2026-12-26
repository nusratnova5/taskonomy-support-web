import { CircleHelp } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AccountDropdown } from "@/components/account-dropdown";
import { ThemeButton } from "@/components/theme-toggle";
import { iconButton, menuItem } from "@/components/ui/styles";
import { signOut } from "@/lib/auth/actions";
import { getSessionRole, getSessionUser } from "@/lib/auth/session";
import { SHORTCUTS } from "@/lib/tickets/shortcuts";
import { initials } from "@/lib/tickets/thread";

async function Account() {
  const user = await getSessionUser();
  if (!user) return null;
  return (
    <AccountDropdown initials={initials(user.name ?? user.email)}>
      <div className="mb-1 border-b border-border px-3 py-2">
        {user.name && <p className="truncate font-medium">{user.name}</p>}
        <p className="truncate text-muted-foreground">{user.email}</p>
      </div>
      <Link href="/team/account" className={menuItem}>Account</Link>
      <details className="fold">
        <summary className={`${menuItem} cursor-pointer`}>Keyboard shortcuts</summary>
        <dl className="space-y-1 px-3 py-2 text-xs text-muted-foreground">
          {SHORTCUTS.map(([keys, does]) => (
            <div key={keys} className="flex justify-between gap-3">
              <dt className="font-medium text-foreground">{keys}</dt>
              <dd>{does}</dd>
            </div>
          ))}
        </dl>
      </details>
      <form action={signOut}>
        <button type="submit" className={`${menuItem} text-muted-foreground`}>Sign out</button>
      </form>
    </AccountDropdown>
  );
}

/** Who is signed in, by role, so an admin sees "Admin" and an agent sees "Agent". */
async function Role() {
  const role = await getSessionRole();
  if (!role) return null;
  return <span className="rounded-control bg-tint px-2 py-1 text-xs font-semibold text-brand">{role === "admin" ? "Admin" : "Agent"}</span>;
}

/** The way to the public support site, for everyone on the team. On a phone only the icon fits. */
async function SupportSite() {
  if (!(await getSessionRole())) return null;
  return (
    <>
      <Link href="/" aria-label="Support site" data-tip="Support site" className={`${iconButton} sm:hidden`}>
        <CircleHelp aria-hidden className="size-4" />
      </Link>
      <Link href="/" className="hidden items-center gap-2 rounded-control px-3 py-2 text-muted-foreground transition-colors duration-[120ms] hover:bg-tint hover:text-foreground sm:flex">
        <CircleHelp aria-hidden className="size-4" />
        Support site
      </Link>
    </>
  );
}

/** The bar across the top of the team area: where you are, and you. */
export function Topbar() {
  return (
    <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-3 border-b border-border bg-surface px-3 text-sm sm:px-4">
      <Link href="/team/inbox" className="flex items-center gap-2 rounded-control">
        <span className="flex size-7 items-center justify-center rounded-control bg-brand">
          <Image loading="eager" src="/brand/mark.webp" alt="" width={20} height={20} className="size-4 brightness-0 invert [html:not(.light)_&]:invert-0" />
        </span>
        <Image loading="eager" src="/brand/logo-black-sm.webp" alt="" width={116} height={28} className="hidden h-5 w-auto [.light_&]:block max-sm:[.light_&]:hidden" />
        <Image loading="eager" src="/brand/logo-light-sm.webp" alt="" width={116} height={28} className="h-5 w-auto max-sm:hidden [.light_&]:hidden" />
        {/* The name is these words and then the role shown beside the logo, so it contains what is on screen. */}
        <span className="sr-only">Team inbox</span>
        <Suspense fallback={null}>
          <Role />
        </Suspense>
      </Link>
      <div className="ml-auto flex items-center gap-2">
        <Suspense fallback={null}>
          <SupportSite />
        </Suspense>
        <ThemeButton />
        <Suspense fallback={<span className="size-10" />}>
          <Account />
        </Suspense>
      </div>
    </header>
  );
}
