"use client";

import { Activity, BarChart3, BookOpen, CircleHelp, Inbox, LogOut, Megaphone, MessageSquareText, PanelLeftClose, PanelLeftOpen, UserRound, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useSyncExternalStore } from "react";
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

/** Whether the bar shows names, remembered on this computer. */
const KEY = "team-rail-open";
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
function read() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
function save(open: boolean) {
  try {
    localStorage.setItem(KEY, open ? "1" : "0");
  } catch {
    // Without storage the choice lasts until the page is reloaded.
  }
  listeners.forEach((listener) => listener());
}

const item = "flex h-10 shrink-0 items-center gap-3 rounded-xl transition-colors hover:bg-white/10";

/** Collapsed, the name is a hover label; expanded, it is written out from the medium width up. */
function shape(open: boolean, label: string) {
  return {
    className: `${item} ${open ? "w-10 justify-center md:w-full md:justify-start md:px-2.5" : "w-10 justify-center"}`,
    "aria-label": label,
    "data-tip": open ? undefined : label,
    "data-tip-side": "right",
  };
}
const Name = ({ open, children }: { open: boolean; children: string }) =>
  open ? <span className="hidden truncate text-sm font-medium md:inline">{children}</span> : null;

function Links({ admin, path, open }: { admin: boolean; path: string; open: boolean }) {
  const links = admin ? [...LINKS, { href: "/admin/settings", label: "Team", Icon: Users }] : LINKS;
  return links.map(({ href, label, Icon }) => {
    // Tickets live under /admin/tickets, which is still the inbox.
    const current = href === "/admin" ? path === "/admin" || path.startsWith("/admin/tickets") : path.startsWith(href);
    const { className, ...rest } = shape(open, label);
    return (
      <Link key={href} href={href} {...rest} aria-current={current ? "page" : undefined} className={`${className} ${current ? "bg-brand text-brand-foreground hover:bg-brand" : ""}`}>
        <Icon aria-hidden className="size-5 shrink-0" />
        <Name open={open}>{label}</Name>
      </Link>
    );
  });
}

function Current(props: { admin: boolean; open: boolean }) {
  return <Links {...props} path={usePathname()} />;
}

/** The dark bar: down the side, or across the top of a phone. */
export function Rail({ admin }: { admin: boolean }) {
  const open = useSyncExternalStore(subscribe, read, () => false);
  const Toggle = open ? PanelLeftClose : PanelLeftOpen;
  const toggle = open ? "Collapse sidebar" : "Expand sidebar";
  return (
    <nav aria-label="Team area" className={`flex h-11 shrink-0 items-center gap-1 overflow-x-auto bg-[oklch(0.19_0.012_155)] px-2 text-[oklch(0.85_0.01_150)] md:h-auto md:flex-col md:items-stretch md:overflow-visible md:py-3 ${open ? "md:w-48" : "md:w-14"}`}>
      <button type="button" aria-expanded={open} onClick={() => save(!open)} {...shape(open, toggle)} className={`${shape(open, toggle).className} max-md:hidden`}>
        <Toggle aria-hidden className="size-5 shrink-0" />
        <Name open={open}>Collapse</Name>
      </button>
      <Suspense fallback={<Links admin={admin} path="" open={open} />}>
        <Current admin={admin} open={open} />
      </Suspense>
      <div className="ml-auto flex items-center gap-1 md:mt-auto md:ml-0 md:flex-col md:items-stretch">
        <div className={`hidden md:block [&_button]:text-inherit [&>div]:border-white/15 ${open ? "[&>div]:mx-auto" : "[&>div]:mx-auto [&>div]:flex-col"}`}>
          <ThemeToggle side={open ? "top" : "right"} />
        </div>
        <Link href="/" {...shape(open, "Help centre")}>
          <CircleHelp aria-hidden className="size-5 shrink-0" />
          <Name open={open}>Help centre</Name>
        </Link>
        <Link href="/account" {...shape(open, "Account")}>
          <UserRound aria-hidden className="size-5 shrink-0" />
          <Name open={open}>Account</Name>
        </Link>
        <form action={signOut}>
          <button type="submit" {...shape(open, "Sign out")}>
            <LogOut aria-hidden className="size-5 shrink-0" />
            <Name open={open}>Sign out</Name>
          </button>
        </form>
      </div>
    </nav>
  );
}
