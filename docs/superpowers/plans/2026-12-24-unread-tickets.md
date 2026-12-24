# Unread Tickets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Each team member sees which tickets they have not read, and hears about new ones without reloading.

**Architecture:** `ticket_reads` keeps the last message each person has seen on a ticket, and
`agents.unread_after` a starting line below which everything is read. The team menu asks a small
route every 30 seconds; the inbox re-reads itself only when that answer changed.

**Tech Stack:** Next.js 16.5 (App Router, cacheComponents), Drizzle, Postgres, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-24-unread-tickets-design.md`

## Global Constraints

- Every ticket query goes through `visible(who)` in `src/db/scope.ts`; every action and route checks the team member itself.
- Row level security is on for every table.
- The migration must be safe to run before the new code is live.
- Nothing is marked read by rendering or prefetching a page, only by it being on screen.

## Review Focus

- A reply arrives while the ticket is open in a background tab: stays unread until the tab is looked at.
- A teammate is added later: old tickets are not all unread.
- An agent limited to their own tickets: no count of, or marks on, other tickets.
- Two tabs report reads out of order: a read never goes backwards.
- The sign-in has ended: the poll stays quiet, and polling never keeps a session alive.

---

### Task 1: What each person has read

**Files:** `src/db/schema.ts`, `drizzle/0013_*.sql`, create `src/db/unread.ts`, `src/db/team.ts`; test `tests/db/unread.test.ts`

**Produces:**
- `isUnread(who: Reach): SQL`, for the `where` of a ticket query
- `ticketUnread(db, id, who): Promise<boolean>`
- `markRead(db, who, id, upTo): Promise<boolean>`; false when they may not open the ticket
- `inboxPulse(db, who): Promise<{ unread: number; stamp: string }>`; `stamp` changes when the list may have

- [ ] Tests: each rule under Behaviour, and the Review Focus lines on scope, order and joining
- [ ] Table `ticket_reads (agent_email, ticket_id, message_id)`, primary key on the first two, index on `ticket_id`
- [ ] Column `agents.unread_after integer not null default 0`; the migration sets it to the newest message for existing people, `saveMember` for new ones
- [ ] `src/db/unread.ts`

### Task 2: The list

**Files:** `src/lib/tickets/inbox.ts`, `src/db/inbox.ts`, `src/components/inbox/{inbox,bulk-list,views,ticket}.tsx`, create `src/components/inbox/mark-read.tsx`, `src/app/team/actions.ts`; tests `tests/db/{inbox,team-actions}.test.ts`, `tests/lib/wording.test.tsx`

**Consumes:** Task 1. **Produces:** view `"unread"`; `listInbox(db, query, who, openId?)` with `unread: boolean` on rows; action `markTicketRead(id, upTo)`

- [ ] Tests: the view's count matches its list, the open ticket stays listed, the action refuses outsiders
- [ ] View, button, row styling, and `MarkRead`, which waits until the page is visible

### Task 3: Counts and updating

**Files:** create `src/app/api/team/unread/route.ts`, `src/components/inbox/use-unread.ts`, `src/lib/team/unread.ts`; modify `src/components/inbox/rail.tsx`, `src/app/team/layout.tsx`, `src/proxy.ts`; tests `tests/db/unread-route.test.ts`, `tests/lib/unread.test.ts`

**Consumes:** `inboxPulse`. **Produces:** `titleWithCount(title, count)`, `badge(count)` ("99+" above 99), `useUnread(server)`

- [ ] Tests: 401 for anyone not on the team, own scope only, title with and without a count, proxy leaves the route alone
- [ ] Route, hook, badge in the wide, collapsed and phone menus

### Task 4: Check

- [ ] Tests, types, lint and build
- [ ] In the browser: new ticket appears by itself, opening clears it, a half-typed reply survives, phone width, dark theme
