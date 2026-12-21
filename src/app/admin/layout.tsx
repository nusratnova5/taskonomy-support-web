import { Inbox } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AccountMenu } from "@/components/account-menu";
import { NavLink } from "@/components/nav-link";
import { ThemeToggle } from "@/components/theme-toggle";
import { getAgentRole } from "@/db/agents";
import { getDb } from "@/db/client";
import { getSessionUser } from "@/lib/auth/session";

/** Only hides the link: the settings page checks for itself. */
async function AdminLinks() {
  const user = await getSessionUser();
  if (!user || (await getAgentRole(getDb(), user.email)) !== "admin") return null;
  return <NavLink href="/admin/settings">Team</NavLink>;
}

export default function TeamLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-border bg-surface px-3 text-sm">
        <Link href="/admin" className="flex shrink-0 items-center gap-2 rounded-control font-bold">
          <Inbox aria-hidden className="size-4 text-brand" />
          Team inbox
        </Link>
        <nav aria-label="Team area" className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto whitespace-nowrap">
          <NavLink href="/admin/content">Content</NavLink>
          <NavLink href="/admin/changelog">Changelog</NavLink>
          <NavLink href="/admin/status">Status</NavLink>
          <NavLink href="/admin/replies">Saved replies</NavLink>
          <NavLink href="/admin/reports">Reports</NavLink>
          <Suspense>
            <AdminLinks />
          </Suspense>
          {/* Phones have no room for the right-hand side, so the ways out go here. */}
          <span className="md:hidden">
            <NavLink href="/account">Account</NavLink>
          </span>
          <Link href="/" className="rounded-control px-2.5 py-1.5 hover:bg-tint md:hidden">Help centre</Link>
        </nav>
        <div className="hidden items-center gap-2 md:flex [&_a[href='/admin']]:hidden">
          <Link href="/" className="rounded-control px-2.5 py-1.5 whitespace-nowrap hover:bg-tint">Help centre</Link>
          <ThemeToggle />
          <Suspense>
            <AccountMenu />
          </Suspense>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col [&>section]:my-6 [&>section]:px-4">{children}</div>
    </>
  );
}
