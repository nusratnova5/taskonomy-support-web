# Team Inbox Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the team ticket queue and ticket page with a three-pane inbox with views, search, filters, tags and bulk actions.

**Architecture:** `/admin` and `/admin/tickets/[id]` both render one server component, `Inbox`, driven by the address. Queries live in `src/db`, address parsing in one pure module, and small client components handle selection, drafts and shortcuts.

**Tech Stack:** Next.js 16, React 19, Drizzle, PostgreSQL, Tailwind 4, lucide-react, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-22-team-inbox-design.md`

## Global Constraints

- Read `node_modules/next/dist/docs/` before using a Next API.
- Every page read and server action calls `requireAgent()` itself.
- Customers never receive tags, notes or activity.
- New tables have `.enableRLS()`. No new UI library.
- Tag names: 1 to 30 characters, case-insensitive unique.
- 50 tickets per page. Columns: all four from 1280px; details behind a button 1024–1279px; one column below 1024px.
- WCAG 2.1 AA. Current colour and type tokens, light and dark.
- Work on branch `team-inbox`. Leave changes that were already uncommitted out of its commits.

## Review Focus

- Search for `50%` or `a_b`: matched literally.
- Bulk change where one ticket was deleted meanwhile: the others change, the count says how many.
- A tag typed as `  Billing ` when `billing` exists: the same tag.
- A view count and its list disagreeing: with no search or filters they are equal.
- A junk address (`?view=x&page=-1&tag=abc`): the default view, never an error.

---

### Task 1: Tags

**Files:** Modify `src/db/schema.ts`, `tests/db/helpers.ts`; create `src/db/tags.ts`, `drizzle/0006_*.sql`; test `tests/db/tags.test.ts`.

**Interfaces — Produces:**
`cleanTag(name: string): string | null` · `addTag(db, actor: string, ticketIds: number[], name: string): Promise<{ id: number; name: string } | null>` · `removeTag(db, actor, ticketIds, tagId: number): Promise<void>` · `listTags(db): Promise<{ id, name, uses }[]>` · `tagsFor(db, ticketIds): Promise<Map<number, { id, name }[]>>` · `renameTag(db, actor, tagId, name): Promise<boolean>` (false if taken or invalid) · `deleteTag(db, actor, tagId): Promise<void>`

- [ ] **Step 1:** Tests: `"  Billing "` and `"billing"` give one tag; `""` and 31 characters give null; adding twice links once; unknown ticket ids are skipped; delete removes the links, not the tickets; rename onto an existing name returns false.
- [ ] **Step 2:** `npm test -- tests/db/tags` — fails.
- [ ] **Step 3:** Tables `tags` (id, name, createdAt; unique index on `lower(name)`) and `ticket_tags` (ticketId, tagId; primary key both; cascade both). Add to the truncate list. `npm run db:generate`. Write `tags.ts`, recording `ticket: tag <name>` / `ticket: untag <name>` in `audit_log` with the ticket id as target.
- [ ] **Step 4:** `npm test` — passes.
- [ ] **Step 5:** Commit `feat: ticket tags`.

### Task 2: Finding tickets

**Files:** Create `src/lib/tickets/inbox.ts`, `src/db/inbox.ts`; test `tests/lib/inbox.test.ts`, `tests/db/inbox.test.ts`.

**Interfaces — Produces:**
```ts
type View = "open" | "mine" | "unassigned" | "waiting" | "solved" | "closed" | "all";
type Sort = "queue" | "activity" | "newest";
type InboxQuery = { view: View; q: string; status?: Status; priority?: Priority; topicId?: number; assignee?: string; tagId?: number; sort: Sort; page: number };
parseInbox(params: Record<string, string | string[] | undefined>): InboxQuery
inboxHref(query: Partial<InboxQuery>, ticketId?: number): string   // omits defaults
listInbox(db, query, me: string): Promise<{ rows: Row[]; more: boolean }>  // shows page * 50
viewCounts(db, me: string): Promise<Record<View, number>>
customerTickets(db, email: string, exceptId: number): Promise<{ id, subject, status, updatedAt }[]>  // newest 5
ticketActivity(db, id: number): Promise<{ actor, action, createdAt }[]>  // actions starting "ticket: "
```
`Row` = id, subject, status, priority, assignee, email, name, topic, updatedAt, createdAt, tags.
Views: `open` status open; `mine` assignee me and open or waiting; `unassigned` no assignee and open or waiting; `waiting`, `solved`, `closed` by status; `all` everything. Filters narrow the view. `assignee: "none"` means unassigned.

- [ ] **Step 1:** Tests: junk params give `{ view: "open", q: "", sort: "queue", page: 1 }`; `inboxHref(parseInbox({}))` is `/admin`; each view lists the right tickets and its count equals the list length; search finds by `#id`, subject, message body, note body, name and email, and treats `50%` and `a_b` literally; each filter and each sort; 51 tickets give 50 rows and `more`; `customerTickets` excludes the open one.
- [ ] **Step 2:** Run — fails.
- [ ] **Step 3:** Implement. Search uses `ilike` with `\`, `%`, `_` escaped and `exists` over `ticket_messages`. Queue sort: urgent, normal, low, then oldest `updatedAt`.
- [ ] **Step 4:** `npm test` — passes.
- [ ] **Step 5:** Commit `feat: inbox views, search and filters`.

### Task 3: Changing tickets

**Files:** Modify `src/db/agent-tickets.ts`, `src/app/admin/actions.ts`, `tests/db/tickets.test.ts`, `tests/db/team-actions.test.ts`.

**Interfaces:**
- Consumes: Task 1 functions.
- Produces: `updateTicket(db, actor, id, change: Partial<Fields>, seen?: Partial<Fields>)` where `Fields = { status, priority, assignee: string | null, topicId: number | null }`, same return as now. Actions `changeTicket(state, data)` (`id`, `field`, `value`, `seen`), `bulkChange(state, data)` (`id` repeated up to 50, `field`, `value`; `field` also `addTag` / `removeTag`; returns `message: "Changed N tickets."`). `queue`, `listPlans` and `QueueFilter` are removed.

- [ ] **Step 1:** Tests: changing one field leaves the others; a stale `seen` changes nothing; a non-member assignee and an unknown topic are refused; bulk solve emails each newly solved customer once; bulk with a missing id changes the rest and reports the count; `bulkChange` and `changeTicket` reject a non-agent; each change writes a `ticket: …` audit row.
- [ ] **Step 2:** Run — fails.
- [ ] **Step 3:** Implement; reply and note audit actions become `ticket: reply` and `ticket: note`. Move the queue assertions in `tickets.test.ts` to Task 2's tests.
- [ ] **Step 4:** `npm test` — passes.
- [ ] **Step 5:** Commit `feat: single-field and bulk ticket changes`.

### Task 4: Three panes and the list

**Files:** Create `src/app/admin/layout.tsx`, `src/components/inbox/{inbox,views,filters,ticket-list}.tsx`; modify `src/app/admin/page.tsx`, `src/app/globals.css`.

**Interfaces:**
- Consumes: `parseInbox`, `inboxHref`, `listInbox`, `viewCounts`, `listTags`.
- Produces: `<Inbox searchParams ticketId?>`; the list renders a checkbox `name="id"` per row.

- [ ] **Step 1:** `admin/layout.tsx`: a `data-team` wrapper with a slim bar (Inbox, Content, Changelog, Status, Saved replies, Reports, Team for admins, back to site, account). In `globals.css`, `body:has([data-team])` hides the site header and footer and lets `main` use the full width.
- [ ] **Step 2:** Views rail with counts and `aria-current`; search as a GET form keeping the view; filters and sort as a GET form with removable chips; rows with priority mark, subject, customer, tags, assignee and age; "Load more" raises `page`; empty state per view.
- [ ] **Step 3:** `npm test && npm run lint && npm run build` — pass.
- [ ] **Step 4:** Commit `feat: three-pane team inbox list`.

### Task 5: The ticket pane

**Files:** Create `src/components/inbox/{thread,reply-box,details}.tsx`; modify `src/app/admin/tickets/[id]/page.tsx`; delete its `reply.tsx`.

**Interfaces:** Consumes `getTicket`, `sendAgentReply`, `changeTicket`, `bulkChange` (tags), `customerTickets`, `ticketActivity`, `tagsFor`.

- [ ] **Step 1:** Page renders `Inbox` with the ticket; unknown id is `notFound()`.
- [ ] **Step 2:** Thread with the existing `Conversation`. Reply and Team note as ARIA tabs, both forms kept mounted so each keeps its text; note tab uses a warning tint and the button "Add note".
- [ ] **Step 3:** Details: each select submits on change with the value it showed as `seen`; "Assign to me"; tags with add (datalist of existing) and remove; customer's tickets; rating; activity. Behind a "Details" button below 1280px.
- [ ] **Step 4:** `npm test && npm run lint && npm run build` — pass.
- [ ] **Step 5:** Commit `feat: ticket pane with notes, details and tags`.

### Task 6: Bulk bar, shortcuts, tag management

**Files:** Create `src/components/inbox/{bulk-bar,shortcuts}.tsx`, `src/lib/tickets/shortcuts.ts`; modify `src/app/admin/settings/{page.tsx,actions.ts}`; test `tests/lib/shortcuts.test.ts`, `tests/db/settings-actions.test.ts`.

**Interfaces — Produces:** `shortcut(key: string, typing: boolean, modified: boolean): "next" | "previous" | "reply" | "note" | "search" | null`

- [ ] **Step 1:** Tests: `j,k,r,n,/` map; null while typing or with Ctrl, Cmd or Alt. A plain agent cannot rename or delete a tag; an admin can.
- [ ] **Step 2:** Run — fails.
- [ ] **Step 3:** Bulk bar appears when rows are ticked, with "select all" and the count. Shortcuts component uses `shortcut`. Team page lists tags with rename and delete.
- [ ] **Step 4:** `npm test && npm run lint && npm run build` — pass.
- [ ] **Step 5:** Commit `feat: bulk actions, shortcuts and tag management`.

### Task 7: Check it on screen

- [ ] **Step 1:** Build and start on port 3001 with `NEXT_PUBLIC_SITE_URL=http://localhost:3001`, leaving any server on 3000 alone. Use a test admin and test tickets, removed afterwards.
- [ ] **Step 2:** At 1440, 1200 and 390px, light and dark: every view, search, filter chips, bulk assign, tag, reply, note, shortcuts, keyboard-only pass, a 150-character subject.
- [ ] **Step 3:** Run the `web-design-guidelines` skill on `src/components/inbox`; fix findings within this plan.
- [ ] **Step 4:** `npm test && npm run lint && npm run build` — pass. Commit `fix: inbox layout and accessibility`.
