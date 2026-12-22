"use client";

import { Activity, BarChart3, BookOpen, Inbox, Megaphone, MessageSquareText, MessagesSquare, PanelLeftClose, PanelLeftOpen, UserRound, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useSyncExternalStore } from "react";

const LINKS: { href: string; label: string; Icon: typeof Inbox; page?: string }[] = [
  { href: "/team/inbox", label: "Inbox", Icon: Inbox },
  { href: "/team/chats", label: "Chats", Icon: MessagesSquare },
  { href: "/team/content", label: "Content", Icon: BookOpen, page: "content" },
  { href: "/team/changelog", label: "Changelog", Icon: Megaphone, page: "changelog" },
  { href: "/team/status", label: "Status", Icon: Activity, page: "status" },
  { href: "/team/customers", label: "Customers", Icon: UserRound, page: "customers" },
  { href: "/team/saved-replies", label: "Saved replies", Icon: MessageSquareText, page: "replies" },
  { href: "/team/reports", label: "Reports", Icon: BarChart3, page: "reports" },
];

/** Whether the bar shows names, remembered on this computer. */
const KEY = "team-rail-open-v2";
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

const item = "flex h-10 shrink-0 items-center gap-3 rounded-field transition-colors hover:bg-white/10";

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

function Links({ admin, pages, path, open, chats }: { admin: boolean; pages: string[]; path: string; open: boolean; chats: number }) {
  // The inbox is everyone's; the rest only where an admin opened that page.
  const shown = LINKS.filter((link) => !link.page || pages.includes(link.page));
  const links = admin ? [...shown, { href: "/team/members", label: "Team", Icon: Users }] : shown;
  return links.map(({ href, label, Icon }) => {
    const current = path.startsWith(href);
    const waiting = href === "/team/chats" ? chats : 0;
    const { className, ...rest } = shape(open, waiting ? `${label}, ${waiting} waiting` : label);
    return (
      <Link key={href} href={href} {...rest} aria-current={current ? "page" : undefined} className={`${className} relative ${current ? "bg-brand text-brand-foreground hover:bg-brand" : ""}`}>
        <Icon aria-hidden className="size-5 shrink-0" />
        <Name open={open}>{label}</Name>
        {waiting > 0 && (
          <span aria-hidden className="absolute top-0.5 right-0.5 flex min-w-4 items-center justify-center rounded-full bg-warning px-1 text-2xs font-semibold text-foreground md:static md:ml-auto">
            {waiting}
          </span>
        )}
      </Link>
    );
  });
}

function Current(props: { admin: boolean; pages: string[]; open: boolean; chats: number }) {
  return <Links {...props} path={usePathname()} />;
}

/** The dark bar: down the side, or across the top of a phone. An agent sees the inbox and the pages an admin opened to them. */
export function Rail({ admin, pages = [], chats = 0 }: { admin: boolean; pages?: string[]; chats?: number }) {
  const open = useSyncExternalStore(subscribe, read, () => false);
  const Toggle = open ? PanelLeftClose : PanelLeftOpen;
  const toggle = open ? "Collapse sidebar" : "Expand sidebar";
  return (
    <nav aria-label="Team area" className={`flex h-11 shrink-0 items-center gap-1 overflow-x-auto bg-rail px-2 text-rail-foreground md:sticky md:z-30 md:top-12 md:h-[calc(100dvh-3rem)] md:self-start md:flex-col md:items-stretch md:overflow-visible md:py-3 ${open ? "md:w-48" : "md:w-14"}`}>
      <button type="button" aria-expanded={open} onClick={() => save(!open)} {...shape(open, toggle)} className={`${shape(open, toggle).className} max-md:hidden`}>
        <Toggle aria-hidden className="size-5 shrink-0" />
        <Name open={open}>Collapse</Name>
      </button>
      <Suspense fallback={<Links admin={admin} pages={pages} path="" open={open} chats={chats} />}>
        <Current admin={admin} pages={pages} open={open} chats={chats} />
      </Suspense>
    </nav>
  );
}
