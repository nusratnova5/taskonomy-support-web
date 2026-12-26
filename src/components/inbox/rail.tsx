"use client";

import { Activity, BarChart3, BookOpen, Gauge, Inbox, Megaphone, Menu, MessageSquareText, PanelLeftClose, PanelLeftOpen, UserRound, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useRef, useSyncExternalStore } from "react";
import type { Pulse } from "@/db/unread";
import type { MenuGroup } from "@/lib/team/pages";
import { badge } from "@/lib/team/unread";
import { useUnread } from "./use-unread";

const ICONS: Record<string, typeof Inbox> = {
  "/team/inbox": Inbox,
  "/team/customers": UserRound,
  "/team/saved-replies": MessageSquareText,
  "/team/content": BookOpen,
  "/team/changelog": Megaphone,
  "/team/reports": BarChart3,
  "/team/status": Activity,
  "/team/members": Users,
  "/team/limits": Gauge,
};

/** Whether the bar shows names, remembered on this computer. Names are shown until someone hides them. */
const KEY = "team-rail-open-v2";
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
function read() {
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true;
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

const item = "flex shrink-0 items-center gap-3 rounded-field transition-colors";

/** Collapsed, the name is a hover label; expanded, it is written out. */
function shape(open: boolean, label: string) {
  return {
    className: `${item} h-10 hover:bg-white/10 ${open ? "px-3" : "justify-center"}`,
    "aria-label": label,
    "data-tip": open ? undefined : label,
    "data-tip-side": "right",
  };
}
const Name = ({ children }: { children: string }) => <span className="truncate text-sm font-medium">{children}</span>;
const groupTitle = "px-3 pb-1 text-xs font-semibold tracking-wide uppercase";

type Props = { groups: MenuGroup[]; path: string; unread: number };

const INBOX = "/team/inbox";
/** What a screen reader hears, and the hover label. */
const named = (href: string, label: string, unread: number) => (href === INBOX && unread > 0 ? `${label}, ${unread} unread` : label);

/** How many tickets are unread. The name of the link says it too, so this is only for the eye. */
const Count = ({ unread, className = "" }: { unread: number; className?: string }) => (
  <span aria-hidden className={`min-w-5 rounded-full px-1 text-center text-xs leading-5 font-bold tabular-nums ${className}`}>{badge(unread)}</span>
);

/** The column down the side of a wide screen. */
function Column({ groups, path, unread, open }: Props & { open: boolean }) {
  return groups.map(({ title, links }, index) => (
    <div key={title} role="group" aria-label={title} className={open ? "mt-4" : index === 0 ? "mt-1" : "mt-2 border-t border-white/15 pt-2"}>
      {open && groups.length > 1 && <p className={groupTitle}>{title}</p>}
      <div className="flex flex-col gap-1">
        {links.map(({ href, label }) => {
          const Icon = ICONS[href];
          const current = path.startsWith(href);
          const { className, ...rest } = shape(open, named(href, label, unread));
          const counted = href === INBOX && unread > 0;
          return (
            <Link key={href} href={href} {...rest} aria-current={current ? "page" : undefined} className={`relative ${className} ${current ? "bg-brand/20 font-semibold text-white hover:bg-brand/20" : ""}`}>
              <Icon aria-hidden className="size-5 shrink-0" />
              {open && <Name>{label}</Name>}
              {open && counted && " "}
              {counted && <Count unread={unread} className={`bg-white text-black ${open ? "ml-auto" : "absolute -top-1 -right-1"}`} />}
            </Link>
          );
        })}
      </div>
    </div>
  ));
}

/** The bar across the top of a phone: where you are, and a button for the rest. */
function PhoneBar({ groups, path, unread }: Props) {
  const drawer = useRef<HTMLDialogElement>(null);
  const here = groups.flatMap((group) => group.links).find((link) => path.startsWith(link.href))?.label;
  return (
    <>
      <div className="flex h-11 shrink-0 items-center bg-rail px-2 text-rail-foreground md:hidden">
        <button type="button" aria-haspopup="dialog" className={`${item} h-11 px-2 hover:bg-white/10`} onClick={() => drawer.current?.showModal()}>
          <Menu aria-hidden className="size-5 shrink-0" />
          {here && <span className="sr-only">{"Menu, now on "}</span>}
          <Name>{here ?? "Menu"}</Name>
          {unread > 0 && <><Count unread={unread} className="bg-white text-black" /><span className="sr-only">{`, ${unread} unread`}</span></>}
        </button>
      </div>
      {/* Beside the bar, not inside it: hidden with it when a phone is turned, an open drawer would still block the page. */}
      <dialog
        ref={drawer}
        aria-label="Team menu"
        // A chosen page, or a click outside, closes it.
        onClick={(event) => (event.target === event.currentTarget || (event.target as HTMLElement).closest("a")) && event.currentTarget.close()}
        className="drawer overscroll-contain m-0 h-dvh max-h-none w-[min(20rem,85vw)] border-r border-border bg-surface text-foreground backdrop:bg-black/50"
      >
        <nav aria-label="Team area" className="p-3">
          <button type="button" aria-label="Close" className="ml-auto flex size-11 items-center justify-center rounded-control hover:bg-tint" onClick={() => drawer.current?.close()}>
            <X aria-hidden className="size-5" />
          </button>
          {groups.map(({ title, links }) => (
            <div key={title} role="group" aria-label={title} className="mb-4">
              {groups.length > 1 && <p className={`${groupTitle} text-muted-foreground`}>{title}</p>}
              {links.map(({ href, label }) => {
                const Icon = ICONS[href];
                const current = path.startsWith(href);
                return (
                  <Link key={href} href={href} aria-label={named(href, label, unread)} aria-current={current ? "page" : undefined} className={`${item} h-11 px-3 hover:bg-tint ${current ? "bg-tint text-brand" : ""}`}>
                    <Icon aria-hidden className="size-5 shrink-0" />
                    <Name>{label}</Name>
                    {href === INBOX && unread > 0 && <Count unread={unread} className="ml-auto bg-brand text-brand-foreground" />}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </dialog>
    </>
  );
}

function Bars({ groups, path, unread }: Props) {
  const open = useSyncExternalStore(subscribe, read, () => true);
  const Toggle = open ? PanelLeftClose : PanelLeftOpen;
  return (
    <>
      <PhoneBar groups={groups} path={path} unread={unread} />
      {/* Collapsed, nothing may be cut off: the hover labels stand outside the bar. */}
      <nav aria-label="Team area" className={`sticky top-12 z-30 hidden h-[calc(100dvh-3rem)] shrink-0 flex-col self-start bg-rail px-2 py-3 text-rail-foreground md:flex ${open ? "w-48 overflow-y-auto" : "w-14"}`}>
        <button type="button" aria-expanded={open} onClick={() => save(!open)} {...shape(open, open ? "Collapse sidebar" : "Expand sidebar")}>
          <Toggle aria-hidden className="size-5 shrink-0" />
          {open && <Name>Collapse</Name>}
        </button>
        <Column groups={groups} path={path} unread={unread} open={open} />
      </nav>
    </>
  );
}

type RailProps = { groups: MenuGroup[]; unread?: Pulse | null };

function Current({ groups, unread = null }: RailProps) {
  return <Bars groups={groups} path={usePathname()} unread={useUnread(unread)} />;
}

/** The team menu: a dark column down the side, or a bar with a menu button on a phone. */
export function Rail({ groups, unread }: RailProps) {
  return (
    <Suspense fallback={<Bars groups={groups} path="" unread={unread?.unread ?? 0} />}>
      <Current groups={groups} unread={unread} />
    </Suspense>
  );
}
