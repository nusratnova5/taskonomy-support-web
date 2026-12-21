"use client";

import { Activity, BarChart3, BookOpen, CircleHelp, Inbox, LogOut, Megaphone, MessageSquareText, UserRound, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { signOut } from "@/lib/auth/actions";

const LINKS = [
  { href: "/admin", label: "Inbox", Icon: Inbox },
  { href: "/admin/content", label: "Content", Icon: BookOpen },
  { href: "/admin/changelog", label: "Changelog", Icon: Megaphone },
  { href: "/admin/status", label: "Status", Icon: Activity },
  { href: "/admin/replies", label: "Saved replies", Icon: MessageSquareText },
  { href: "/admin/reports", label: "Reports", Icon: BarChart3 },
];

const item = "flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-white/10";

function Links({ admin, path }: { admin: boolean; path: string }) {
  const links = admin ? [...LINKS, { href: "/admin/settings", label: "Team", Icon: Users }] : LINKS;
  return links.map(({ href, label, Icon }) => {
    // Tickets live under /admin/tickets, which is still the inbox.
    const current = href === "/admin" ? path === "/admin" || path.startsWith("/admin/tickets") : path.startsWith(href);
    return (
      <Link key={href} href={href} title={label} aria-label={label} aria-current={current ? "page" : undefined} className={`${item} ${current ? "bg-brand text-brand-foreground hover:bg-brand" : ""}`}>
        <Icon aria-hidden className="size-5" />
      </Link>
    );
  });
}

function Current({ admin }: { admin: boolean }) {
  return <Links admin={admin} path={usePathname()} />;
}

/** The dark icon bar: down the side, or across the top of a phone. */
export function Rail({ admin }: { admin: boolean }) {
  return (
    <nav aria-label="Team area" className="flex h-11 shrink-0 items-center gap-1 overflow-x-auto bg-[oklch(0.19_0.012_155)] px-2 text-[oklch(0.85_0.01_150)] md:h-auto md:w-14 md:flex-col md:overflow-visible md:py-3">
      <Suspense fallback={<Links admin={admin} path="" />}>
        <Current admin={admin} />
      </Suspense>
      <div className="ml-auto flex items-center gap-1 md:mt-auto md:ml-0 md:flex-col">
        <div className="hidden md:block [&_button]:text-inherit [&>div]:flex-col [&>div]:border-white/15">
          <ThemeToggle />
        </div>
        <Link href="/" title="Help centre" aria-label="Help centre" className={item}>
          <CircleHelp aria-hidden className="size-5" />
        </Link>
        <Link href="/account" title="Account" aria-label="Account" className={item}>
          <UserRound aria-hidden className="size-5" />
        </Link>
        <form action={signOut}>
          <button type="submit" title="Sign out" aria-label="Sign out" className={item}>
            <LogOut aria-hidden className="size-5" />
          </button>
        </form>
      </div>
    </nav>
  );
}
