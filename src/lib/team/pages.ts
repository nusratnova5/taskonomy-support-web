/** The team pages an admin can open to an agent; the inbox is always theirs, and the team page is for admins only. */
export const TEAM_PAGES = [
  { key: "content", label: "Content", href: "/team/content" },
  { key: "changelog", label: "What's new", href: "/team/changelog" },
  { key: "status", label: "Status", href: "/team/status" },
  { key: "customers", label: "Customers", href: "/team/customers" },
  { key: "replies", label: "Saved replies", href: "/team/saved-replies" },
  { key: "reports", label: "Reports", href: "/team/reports" },
] as const;

export type TeamPage = (typeof TEAM_PAGES)[number]["key"];
export const PAGE_KEYS = TEAM_PAGES.map((page) => page.key) as [TeamPage, ...TeamPage[]];

/** Keeps only known pages, once each, in the order they are listed. */
export const cleanPages = (pages: readonly string[]): TeamPage[] => PAGE_KEYS.filter((key) => pages.includes(key));

export type MenuGroup = { title: string; links: { href: string; label: string }[] };

/** The team menu in named groups. The inbox is everyone's; an agent sees only the pages an admin opened to them, and no empty group. */
export function menuGroups(admin: boolean, pages: readonly string[]): MenuGroup[] {
  const open = (...keys: TeamPage[]) =>
    keys.flatMap((key) => TEAM_PAGES.filter((page) => page.key === key && pages.includes(key)).map(({ href, label }) => ({ href, label })));
  const settings = [
    { href: "/team/members", label: "Team" },
    { href: "/team/limits", label: "Limits" },
  ];
  return [
    { title: "Tickets", links: [{ href: "/team/inbox", label: "Inbox" }, ...open("customers", "replies")] },
    { title: "Website", links: open("content", "changelog") },
    { title: "Insights", links: open("reports", "status") },
    { title: "Settings", links: admin ? settings : [] },
  ].filter((group) => group.links.length > 0);
}
