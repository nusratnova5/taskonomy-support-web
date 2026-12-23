# Clearer Navigation and Spacing Rules Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the CEO's two comments on the site: "navigation is confusing" and "use design spacing rules".

**Architecture:** The spacing rule comes first and a test enforces it, so every later change has to follow it. Then the public menus, the customer's path through tickets, and the team area are changed one at a time. No database change and no new package.

**Tech Stack:** Next.js 16, React 19, Tailwind 4, lucide-react, Vitest.

**Spec:** The table below, from a review of the local site as visitor, customer, agent and admin on 23 December 2026. There is no separate design document.

## What changes

| # | Problem found | What we do | Task |
|---|---|---|---|
| S | No spacing rule: 123 of 595 spacing values in 52 files are off the scale | One scale, enforced by a test | 1 |
| F | Dropdown labels are 16px, others 14px; admin forms start 41px down; New ticket is 1,120px wide; the expired-link page has no card | One label style, 24px all round, 640px, shared card | 2 |
| 1 | Tickets are missing from the main menu | "My tickets" when signed in, "Contact us" for visitors | 3 |
| 3 | "Open Taskonomy" is the strongest button on public pages | Outline button | 3 |
| 7 | Footer has no Community or ticket link | Add both | 3 |
| H | Header controls are 32 to 42px tall; mobile links 32px; 104px above the footer | 40px, 44px, 64px | 3 |
| 2 | One thing has several names | One name each, enforced by a test | 4 |
| 5 | "Open a ticket" leads to sign-in with no reason given | Say why | 5 |
| 8 | Your own public ticket leads back to Community | Leads back to My tickets | 5 |
| 9 | "New ticket" from Community starts as Private | Starts as Public | 5 |
| 4 | Home and Docs show the same topic grid | Home shows short topic links only | 6 |
| 6 | Guide breadcrumb skips Docs; sidebar guides sit 3px in | "Docs / Topic"; 16px | 6 |
| 12 | Nine team links in one flat list, shown as icons | Four named groups, names shown | 7 |
| 13 | On a phone the team menu is icons, the last one cut off | A menu button with names | 7 |
| 10 | "No access" shows a bare "Page not found" | Message inside the team area | 7 |
| 11 | Agents have no link to the public site; nobody does on a phone | Link for everyone, on every size | 7 |
| 14 | Seven inbox filters; Status repeats the view menu | Three shown, three under "More filters" | 8 |
| 15 | Solve, Status and Priority are icons without names | Add the names | 8 |

## Global Constraints

- **Spacing scale:** 4, 8, 12, 16, 24, 32, 48, 64px. In Tailwind: `1 2 3 4 6 8 12 16`, plus `0`, `px` and `auto`. It covers margin, padding, gap and space, not widths or heights.
- **Fixed values:** 24px under a page title. 48px between page sections. 64px above the footer. Header controls 40px. Fields 44px. Links in mobile menus 44px. New ticket form 640px wide.
- **Names:** Docs · FAQ · Community · What's new · Contact us · My tickets · New ticket · Support site (the public site, seen from the team area). One article is still a "guide".
- Private stays the default for tickets. Only the exact address `?visibility=public` preselects Public, and the server's own check does not change.
- Page addresses do not change. Old links keep working, including inbox links with `?status=`.
- Hiding a link is not a check: every page still checks the person itself, as now.
- Tokens and shared pieces from `docs/design-system.md`. WCAG 2.1 AA in both themes. Nothing opens without `fold`, `pop`, `panel` or `drawer`.
- Read the matching guide in `node_modules/next/dist/docs/app/` before using a Next API.
- Work on a new branch `navigation-spacing`, from `main`. Commit after each task. Do not push. Do not touch `live-chat`.
- **Full check:** `npx vitest run tests/lib` · `npx vitest run tests/db` · `npm run lint` · `npx next typegen && npx tsc --noEmit`. Expected: no failures, no errors.

## Review Focus

- `/tickets/new?visibility=PUBLIC`, `?visibility=` or the value given twice: the form starts as Private. (Task 5)
- A signed-in customer opens `/team/inbox`: still the public "Page not found", with no team menu around it. (Task 7)
- An old inbox link such as `?status=solved&tag=3`: still filters, and both filters can be seen and cleared. (Task 8)
- An agent with only the inbox: no empty group titles in the menu. (Task 7)
- Sign-in reached with no page, or a page that only looks similar (`/tickets/newest`): no wrong reason shown. (Task 5)

## Files

| File | Responsibility |
|---|---|
| `tests/lib/design.test.ts` | Also checks the spacing scale and the names |
| `src/components/ui/styles.ts`, `button.ts`, `src/components/form-styles.ts` | Shared control sizes and `sectionGap` |
| `src/components/tickets-link.tsx` (new) | The last main menu link: My tickets, Contact us or nothing |
| `src/components/topic-links.tsx` (new) | Short topic links for the home page |
| `src/lib/auth/redirect.ts` | Why someone is asked to sign in |
| `src/lib/team/pages.ts` | Groups of the team menu |
| `src/app/team/not-found.tsx` (new) | "You can't open this page", inside the team area |
| `src/lib/tickets/inbox.ts` | Which filters are shown and which are tucked away |

---

### Task 1: The spacing rule

**Files:** Modify `tests/lib/design.test.ts`, `docs/design-system.md`, `src/app/team/design/page.tsx`, `src/app/globals.css`, `src/components/ui/styles.ts`, and the 52 files the test names.

**Produces:** `export const sectionGap = "mt-12"` in `src/components/ui/styles.ts`.

- [ ] **Step 1:** `git switch -c navigation-spacing main`. Commit this plan: `docs: plan for navigation and spacing`.
- [ ] **Step 2: Write the failing test** in `tests/lib/design.test.ts`:

```ts
/** 4, 8, 12, 16, 24, 32, 48 and 64px. */
const OFF_SCALE = /(?<![\w-])-?(?:p|m|gap|space|scroll-m|scroll-p)[trblxyse]?(?:-[xy])?-(?!(?:0|1|2|3|4|6|8|12|16|px|auto)(?![\w.\/-]))(?:\[|\d)/;
it("spaces everything on the scale", () => expect(breaking(OFF_SCALE)).toEqual([]));
```

- [ ] **Step 3:** `npx vitest run tests/lib/design.test.ts` — fails, naming lines in 52 files.
- [ ] **Step 4: Move every value onto the scale.** Use the first row that fits:

| Now | Becomes |
|---|---|
| Page body `py-10` in `site-chrome.tsx` | `pt-8 pb-16` |
| `mt-16` on the footer; `-mb-10` and its comment on the home page | remove |
| Space above a page section: home `mt-16` (2), guide `mt-10` (2), `rating.tsx` and `forum/thread.tsx` `mt-10`, ticket and community ticket `mt-8` | `sectionGap` |
| `p-5` in `Panel`, and every other `5` | `6` |
| `sm:p-10` in `formPanel` | `sm:p-8` |
| `mb-7` / `py-14` on the home page | `mb-8` / `py-16` |
| Other `10` | `8`; footer and "not found" `py-10` become `py-12` |
| `pl-9`, `pl-10` beside a search icon | `pl-8`, with the icon at `left-2` |
| `ml-13` in `limit-row.tsx` | `ml-12`, and the switch label `gap-2` |
| `ml-[4.5rem]` in `controls.tsx` | `ml-16 pl-2` |
| `mt-[12vh]` in `search-panel.tsx` | `mt-16` |
| `0.5` / `1.5` / `2.5` / `3.5` | `1` / `2` / `3` / `4` |

- [ ] **Step 5:** In `globals.css`, for text written in Markdown: `h2` top margin `2rem`, changelog `h3` `1rem`, table cells `0.5rem 0.75rem`.
- [ ] **Step 6:** Add a "Spacing" row to `docs/design-system.md` with the scale and the fixed values from Global Constraints, and name it in the last line about the test. Add a "Spacing" panel to `/team/design` with one bar per step, labelled in px.
- [ ] **Step 7:** Run the design test — passes. Look at home, a guide, `/tickets/new`, `/team/inbox/20` and `/team/members` at 1440 and 375px: nothing overlaps, wraps badly or scrolls sideways.
- [ ] **Step 8:** Full check. Commit: `feat: one spacing scale for the whole site`.

### Task 2: Forms

**Files:** Modify `src/app/globals.css`, `src/components/ui/select.tsx`, `src/components/form-styles.ts`, `src/components/ui/button.ts`, `src/components/action-form.tsx`, `src/app/tickets/new/page.tsx`, `src/app/tickets/page.tsx`, `src/app/request/[token]/page.tsx`; create `tests/lib/forms.test.ts`.

**Produces:** `buttonClass` keeps its signature; `md` is `min-h-10 px-4 py-1 pointer-coarse:min-h-11`, `sm` is `min-h-8 px-3 py-1 text-xs`.

- [ ] **Step 1: Write the failing tests** (`renderToStaticMarkup` from `react-dom/server`):

```ts
it("marks a custom list so its label looks like the others", …)
  // Select({ name: "topicId", options: [] }) renders an element with data-select
  // globals.css matches /label:has\(> :is\([^{]*\[data-select\]/
it("leaves no gap for an empty status line", …)
  // action-form.tsx: the <p role="status"> has className "empty:m-0"
```

- [ ] **Step 2:** `npx vitest run tests/lib/forms.test.ts` — fails.
- [ ] **Step 3: Labels.** Put `data-select` on the outer `<div>` of `Select`. Add `[data-select]` to both label rules in `globals.css`, so the label is 14px medium and the list inside is 16px regular.
- [ ] **Step 4: Sizes.** Shared control in `form-styles.ts`: `min-h-11 px-3 py-2`, so a field and a list are the same height. Buttons as above.
- [ ] **Step 5: The 41px gap.** Give `<p role="status">` in `ActionForm` `className="empty:m-0"`. It must stay in the page, so screen readers hear changes.
- [ ] **Step 6: Page titles.** `/tickets/new` and `/tickets` use `PageHeader`; "New ticket" on My tickets becomes its `actions`, and that page's `mt-6` goes. Wrap the New ticket section in `mx-auto w-full max-w-160`.
- [ ] **Step 7: Expired link.** In `request/[token]/page.tsx`, use `AuthPanel` titled "This link has expired", the text "Send us a new message and we will pick it up from there." (`formLead`), then a `buttonClass()` link "Contact us" to `/contact` with `mt-6`.
- [ ] **Step 8:** Run the tests — pass. Measure in the browser: on `/team/content/guides/<id>` the first label starts 24px (±1) inside the card and Topic, State and Order start on one line; on `/tickets/new` the form is 640px wide and starts 24px under the title.
- [ ] **Step 9:** Full check. Commit: `fix: line up form labels, gaps and widths`.

### Task 3: Main menu, header and footer

**Files:** Create `src/components/tickets-link.tsx`, `tests/lib/tickets-link.test.ts`; modify `src/components/site-header.tsx`, `nav-link.tsx`, `account-menu.tsx`, `account-dropdown.tsx`, `theme-toggle.tsx`, `mobile-menu.tsx`, `search/search-panel.tsx`, `site-footer.tsx`, `ui/styles.ts`, `tests/lib/account-menu.test.ts`.

**Produces:** `async function TicketsLink(): Promise<ReactNode>` — a `NavLink` or null.

- [ ] **Step 1: Write the failing tests**, with the session mocked as in `account-menu.test.ts`:

```ts
it("sends a visitor to the contact page", …)          // href "/contact", text "Contact us"
it("shows a customer their tickets", …)               // role null    → "/tickets", "My tickets"
it("shows an agent their tickets", …)                 // role "agent" → "/tickets"
it("shows an admin neither", …)                       // role "admin" → null
// account-menu.test.ts
it("does not repeat My tickets", …)                   // customer menu links equal ["/account"]
```

- [ ] **Step 2:** `npx vitest run tests/lib/tickets-link.test.ts tests/lib/account-menu.test.ts` — fails.
- [ ] **Step 3: Menu order:** Docs, FAQ, Community, then `TicketsLink` in `<Suspense fallback={null}>`. It is last, so nothing moves when it appears. Remove "My tickets" from `AccountMenu`.
- [ ] **Step 4: Quieter buttons.** "Open Taskonomy" uses `buttonClass("secondary")`; "Back to admin panel" uses `buttonClass("quiet", inline)`.
- [ ] **Step 5: 40px header.** `h-10` on `NavLink` (`px-3`), the search button and `ThemeToggle`; `size-10` on the account button. The team top bar shares the last two and stays 48px tall.
- [ ] **Step 6: 44px on phones.** `NavLink` gets `max-lg:h-11`; `menuItem` becomes `px-3 py-2 max-lg:py-3`; the menu button is `size-11`.
- [ ] **Step 7: Footer.** The Help column reads: Docs, FAQ, Community, What's new, New ticket, Contact us. Links get `py-1` and the list loses its extra gap.
- [ ] **Step 8:** Run the tests — pass. Measure: every header control 40px at 1440; every menu row at least 44px at 375; 64px from content to footer on home, `/faq` and `/tickets`.
- [ ] **Step 9:** Full check. Commit: `feat: put tickets in the main menu and even out the header`.

### Task 4: One name for each thing

**Files:** Modify `tests/lib/design.test.ts` and the files it names; `src/components/docs/sidebar.tsx`.

- [ ] **Step 1: Write the failing test:**

```ts
it("calls each thing by one name", () =>
  expect(breaking(/[Oo]pen a (new )?ticket|[Hh]elp cent(re|er)|label: "Guides"|["(]Changelog/)).toEqual([]));
```

- [ ] **Step 2:** Run it — fails.
- [ ] **Step 3: Rename the words, not the addresses:**

| Now | Becomes |
|---|---|
| Open a ticket (home, guide, search box) | New ticket |
| "open a ticket" inside a sentence (contact, My tickets) | "send a new ticket" |
| Changelog (team menu, page title, breadcrumb, page access list) | What's new |
| Help centre (top bar, team page texts, comments) | Support site |
| "Browse guides" button and "Guides" drawer label | "Browse docs", "Docs" |

- [ ] **Step 4:** Run it — passes. Full check. Commit: `fix: use one name for each part of the site`.

### Task 5: The customer's path through tickets

**Files:** Modify `src/lib/tickets/rules.ts`, `src/lib/auth/redirect.ts`, `src/app/login/page.tsx`, `src/app/tickets/new/page.tsx`, `src/app/community/page.tsx`, `src/app/community/[id]/page.tsx`; tests `tests/lib/rules.test.ts`, `tests/lib/redirect.test.ts`.

**Produces:**
```ts
startVisibility(params: Params): Visibility          // rules.ts
signInReason(next: string | null): string | null     // redirect.ts
```

- [ ] **Step 1: Write the failing tests:**

```ts
expect(startVisibility({ visibility: "public" })).toBe("public");
for (const visibility of [undefined, "", "PUBLIC", "hidden", ["public", "public"]])
  expect(startVisibility({ visibility })).toBe("private");

expect(signInReason("/tickets/new?visibility=public")).toBe("Sign in to send a new ticket.");
expect(signInReason("/tickets")).toBe("Sign in to see your tickets.");
expect(signInReason("/tickets/16")).toBe("Sign in to see your tickets.");
expect(signInReason("/community/20")).toBe("Sign in to reply.");
for (const next of [null, "/account", "/team/inbox", "/tickets/newest", "/login/continue"])
  expect(signInReason(next)).toBeNull();
```

`/tickets/16` means digits only after `/tickets/`.

- [ ] **Step 2:** `npx vitest run tests/lib/rules.test.ts tests/lib/redirect.test.ts` — fails.
- [ ] **Step 3:** Write both functions. `startVisibility` uses `readParams`.
- [ ] **Step 4: New ticket.** `NewTicketPage` takes `searchParams` and reads it inside the existing `Suspense`. The radio button from `startVisibility` starts chosen. Sign-in returns to the same address, with `?visibility=public` when that was asked for. "New ticket" on `/community` links to `/tickets/new?visibility=public`; every other link stays as it is.
- [ ] **Step 5: Sign-in.** Show `signInReason(next)` as the first line under the "Sign in" title, in `<p className={formLead}>`, inside the existing `Suspense`. Without a reason the page looks as it does now.
- [ ] **Step 6: Back link.** On `/community/[id]`, `back` is `{ href: "/tickets", label: "My tickets" }` when `mine`, otherwise Community. It goes by who is looking, not by an address setting, so it also holds after sorting replies or opening an email link.
- [ ] **Step 7:** Run the tests — pass. In the browser, as the test customer: `/tickets` → ticket 18 → back lands on My tickets; Community → New ticket has Public chosen; My tickets → New ticket has Private chosen. Do not send a ticket.
- [ ] **Step 8:** Full check. Commit: `fix: keep customers on their own path through tickets`.

### Task 6: Home and Docs

**Files:** Create `src/components/topic-links.tsx`, `tests/lib/docs-nav.test.ts`; modify `src/app/page.tsx`, `src/components/topic-grid.tsx`, `src/app/docs/page.tsx`, `src/app/docs/[topic]/page.tsx`, `src/app/docs/[topic]/[guide]/page.tsx`, `src/components/docs/sidebar.tsx`.

**Produces:** `TopicLinks({ topics }: { topics: { slug: string; title: string; guides: unknown[] }[] })`.

- [ ] **Step 1: Write the failing tests:**

```ts
it("gives the home page one link per topic and no guide list", …)
  // two topics with 1 and 4 guides → exactly two links, "/docs/a" and "/docs/b"; texts contain "1 guide" and "4 guides"
it("starts the breadcrumb at Docs", …)
  // in both docs pages the source has { href: "/docs", label: "Docs" } and no label: "Support"
```

- [ ] **Step 2:** `npx vitest run tests/lib/docs-nav.test.ts` — fails.
- [ ] **Step 3: Home.** `TopicLinks` is a grid (`gap-4 sm:grid-cols-2 lg:grid-cols-3`) of whole-card links: `TopicIcon`, title as `h3`, "N guides" in quiet text, `p-4`, a border, `rounded-panel`, `hover:bg-tint`. Give the section a visible title "Browse by topic" and a "See all docs" link, laid out like "Recent from the community".
- [ ] **Step 4: Docs.** `TopicGrid` keeps its guide lists. Only Docs uses it now, so drop its `heading` and `className` settings.
- [ ] **Step 5: Breadcrumbs.** Topic page: Docs. Guide page: Docs / topic.
- [ ] **Step 6: Sidebar.** Guides use `ml-4 pl-6`, so their text starts 16px (±1) to the right of the topic's text.
- [ ] **Step 7:** Run the tests — pass. Measure the sidebar step. Full check. Commit: `feat: give home and docs their own job`.

### Task 7: The team menu

**Files:** Modify `src/lib/team/pages.ts`, `src/components/inbox/rail.tsx`, `src/components/inbox/topbar.tsx`, `src/app/team/layout.tsx`; create `src/app/team/not-found.tsx`, `tests/lib/team-menu.test.ts`.

**Produces:**
```ts
// src/lib/team/pages.ts — no icons here; rail.tsx keeps an icon for each address
type MenuGroup = { title: string; links: { href: string; label: string }[] };
menuGroups(admin: boolean, pages: readonly string[]): MenuGroup[]
```

- [ ] **Step 1: Write the failing tests:**

```ts
// menuGroups(true, PAGE_KEYS), as title: labels
//   Tickets:  Inbox, Customers, Saved replies
//   Website:  Content, What's new
//   Insights: Reports, Status
//   Settings: Team, Limits
it("groups the menu for an admin", …)
it("shows an agent only what is open to them", …)
  // (false, [])          → [Tickets: Inbox]
  // (false, ["reports"]) → [Tickets: Inbox], [Insights: Reports]
  // Settings never appears when admin is false
```

- [ ] **Step 2:** `npx vitest run tests/lib/team-menu.test.ts` — fails.
- [ ] **Step 3: Wide screens.** Draw the groups with `overline`-size titles in the rail's own text colour, `mt-4` between groups. Titles show only when names are shown and there is more than one group; collapsed, a thin line stands between groups. Names are shown unless this browser saved "0" (`read()` returns `!== "0"`; the starting value is `true`), so nothing jumps on load.
- [ ] **Step 4: Phones.** Below `md`, the 44px bar shows a menu button and the current page's name. The button opens `<dialog className="drawer">`, built like the Docs drawer, with the same groups in 44px rows. Choosing a link, pressing Escape or clicking outside closes it. Keep the bar at `h-11`: the ticket view's height counts on it.
- [ ] **Step 5: Support site link.** Show it to every team member. Below `sm` it is an `iconButton` with `aria-label` and `data-tip`. This replaces the earlier choice that agents stay in the team area, so update that comment.
- [ ] **Step 6: No access.** Create `team/not-found.tsx`: title "You can't open this page", text "It does not exist, or an admin has not opened it to you. Ask an admin if you need it.", button "Go to the inbox". It must not say which of the two it is.
- [ ] **Step 7: Keep customers out.** In `AdminRail`, call `notFound()` when someone is signed in but is not on the team. Thrown from the layout, it reaches the public page instead of `team/not-found.tsx`.
- [ ] **Step 8:** Run the tests — pass. In the browser: the agent on `/team/content` sees the message with the menu around it; the customer on `/team/inbox` sees the public "Page not found" and no team menu; the admin at 375px can reach Limits.
- [ ] **Step 9:** Full check. Commit: `feat: group and name the team menu`.

### Task 8: The inbox

**Files:** Modify `src/lib/tickets/inbox.ts`, `src/components/inbox/inbox.tsx`, `filters.tsx`, `controls.tsx`, `src/components/ui/styles.ts`; test `tests/lib/inbox.test.ts`.

**Produces:**
```ts
type FilterName = "status" | "priority" | "topic" | "assignee" | "tag" | "visibility" | "sort";
filterGroups(query: InboxQuery): { main: FilterName[]; more: FilterName[]; used: number }   // used: filters set in `more`
```

- [ ] **Step 1: Write the failing tests:**

```ts
expect(filterGroups(parseInbox({}))).toEqual({ main: ["priority", "assignee", "sort"], more: ["topic", "tag", "visibility"], used: 0 });
// An old link still shows what it filters by.
expect(filterGroups(parseInbox({ status: "solved", tag: "3" }))).toEqual({ main: ["status", "priority", "assignee", "sort"], more: ["topic", "tag", "visibility"], used: 1 });
```

- [ ] **Step 2:** `npx vitest run tests/lib/inbox.test.ts` — fails.
- [ ] **Step 3: Filters.** `main` is a row of chips. `more` sits in `<details className="fold">` with the summary "More filters", or "More filters · 1" when some are used; it starts open when `used > 0`. "Clear" stays in the main row, so it is always in view. Status is not offered for new filtering, because the view menu above does that.
- [ ] **Step 4: Sizes.** `chip()` gets `min-h-8 px-3`; chips sit `gap-2` apart.
- [ ] **Step 5: Toolbar.** Add `toolButton` to `styles.ts`: `inline-flex h-8 items-center gap-2 rounded-control px-2 text-xs font-medium` with the colours of `iconButton`. Solve (or Reopen), Status and Priority show icon and name; the name is `max-sm:sr-only`. Remove their hover labels.
- [ ] **Step 6:** Run the tests — pass. In the browser at 1440, 1024 and 375px, on `/team/inbox/20`: the toolbar stays on one line, a list opened inside "More filters" is not cut off, and `/team/inbox?status=solved&tag=3` shows both filters. Do not change the ticket.
- [ ] **Step 7:** Full check. Commit: `feat: simpler inbox filters and named ticket actions`.

### Task 9: Check the whole site

- [ ] **Step 1:** Full check, then `npm run build`. Expected: no errors.
- [ ] **Step 2:** Open every page as visitor, customer, agent and admin at 1440 and 375px, in both themes. Check each row of "What changes" against the screen. Change no data.
- [ ] **Step 3:** With the keyboard only: main menu, phone menus, the inbox filters and the New ticket form. Focus is always visible and returns to the button that opened something.
- [ ] **Step 4:** Take before and after pictures of home, `/tickets`, `/team/inbox/20` and the guide editor for the CEO.
- [ ] **Step 5:** Fix what was found. Commit: `fix: findings from the navigation and spacing review`.
