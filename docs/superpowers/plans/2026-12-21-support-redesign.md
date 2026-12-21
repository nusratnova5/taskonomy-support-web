# Search-first redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the support site modern, minimal and clean, with search as the main way to an answer.

**Architecture:** New colour and shape tokens plus a few shared UI pieces, applied page by page. Live search is a client box calling `GET /api/search`; the rules for it live in plain functions that are tested without a browser. Pages keep their server rendering and data access.

**Tech Stack:** Next.js 16.5.3 (cacheComponents), React 19.3.1, Tailwind 4.3.3, Drizzle, PostgreSQL, Vitest, `lucide-react`.

**Spec:** `docs/superpowers/specs/2026-12-21-support-redesign-design.md`

## Global Constraints

- Before writing Next.js code, read the matching guide in `node_modules/next/dist/docs/` (AGENTS.md).
- One new dependency only: `lucide-react`. No animation library.
- No database changes. No change to tickets, sign-in, email or access rules.
- Public pages keep reading without JavaScript.
- WCAG 2.1 AA, visible focus, full keyboard use.
- All motion stops under `prefers-reduced-motion: reduce`; nothing is hidden waiting for an animation.
- Radii: 8px small controls, 12px buttons and fields, 16px panels. Shadow only on floating things.
- UI copy: sentence case, plain words, no all-caps labels.
- Each changed page is checked at 375px, 768px and 1280px, light and dark, with no sideways scroll and no console errors.
- Tests: `npm test` (needs local database `taskonomy_support_test`). Also `npm run lint` and `npx tsc --noEmit`.
- Preview: a dev server may already run on port 3000; reuse it.
- Signed-in pages need the Supabase test keys in `.env.local`, entered by the user. If missing, report those pages as not visually checked.

## Review Focus

1. A slow answer for an earlier query arrives after a newer one: only results for the text now in the box are shown (Task 5).
2. Enter pressed while composing text with an input method (Japanese, Chinese): nothing opens (Task 5).
3. `Ctrl+K` while writing a ticket description (it deletes to line end on a Mac): the search panel does not open and no text is lost (Task 5).
4. Database or network fails while typing: the box shows "failed" with a link to `/search`; the page keeps working (Tasks 4, 6).
5. Very long titles, subjects and file names at 375px: they wrap, no sideways scroll (Tasks 8, 10).

---

### Task 1: Colour, type and shape tokens

**Files:** Modify `src/app/globals.css`. Create `tests/lib/theme.test.ts`.

**Interfaces:** Produces Tailwind names `bg-background`, `bg-surface`, `text-foreground`, `text-muted-foreground`, `border-border`, `border-input`, `bg-brand`, `text-brand-foreground`, `bg-tint`, `rounded-control` (8px), `rounded-field` (12px), `rounded-panel` (16px), `shadow-float`.

- [ ] **Step 1:** `git switch -c redesign/search-first`, then commit the spec and this plan.
- [ ] **Step 2: Write the failing test.** `theme.test.ts` reads `globals.css`, takes the `:root` (dark) and `.light` blocks, converts each `oklch(L C H)` to relative luminance, and asserts for both themes:

```ts
it.each(["dark", "light"])("%s theme is readable", (theme) => {
  const t = tokens(theme);
  expect(t.background).toEqual(theme === "dark" ? [0.16, 0.008, 155] : [0.985, 0.003, 150]);
  for (const under of [t.background, t.surface]) {
    expect(contrast(t.foreground, under)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t["muted-foreground"], under)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.brand, under)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.input, under)).toBeGreaterThanOrEqual(3);
  }
  expect(contrast(t["brand-foreground"], t.brand)).toBeGreaterThanOrEqual(4.5);
});
```

- [ ] **Step 3:** `npx vitest run tests/lib/theme.test.ts` — expect FAIL on the background values.
- [ ] **Step 4:** Set the tokens to the table in spec section 3. `--tint` is brand at 8% light, 14% dark. Field borders (`--input`) keep their present values. Add the radius names, `--shadow-float`, the `.prose-content` sizes (body 16px/1.7, section title 17px) and one global reduced-motion rule that sets animation and transition durations to near zero, including `::view-transition-*`.
- [ ] **Step 5:** Run the test (PASS), then commit.

### Task 2: Shared pieces

**Files:** Create `src/components/ui/button.ts`, `ui/badge.tsx`, `ui/panel.tsx`, `ui/page-header.tsx`, `ui/row-link.tsx`. Modify `src/components/form-styles.ts`, `action-form.tsx`, `status-badge.tsx`, `package.json`.

**Interfaces:**
- `buttonClass(variant?: "primary" | "secondary" | "quiet", full?: boolean): string` (default `primary`, not full)
- `<Badge tone?="neutral" | "brand" | "warning" | "danger">`
- `<Panel className?>`: surface, hairline, 16px radius
- `<PageHeader title description? crumbs?: { href: string; label: string }[] actions?>`: title 30px
- `<RowLink href title meta?>`: hairline row, tint and arrow nudge on hover, 120ms
- `field` and `button` keep their export names.

- [ ] **Step 1:** `npm install lucide-react`.
- [ ] **Step 2:** Build the pieces; point `field`, `button` and the `ActionForm` submit button at them.
- [ ] **Step 3:** `npm test && npm run lint && npx tsc --noEmit` — all pass.
- [ ] **Step 4:** Check `/contact` in both themes, then commit.

### Task 3: Header and footer

**Files:** Modify `src/components/site-header.tsx`, `site-footer.tsx`, `theme-toggle.tsx`, `account-menu.tsx`, `src/app/layout.tsx`. Create `src/components/mobile-menu.tsx`, `public/brand/mark.svg`.

- [ ] **Step 1:** Header per spec section 4: mark, wordmark, "Support", FAQ, What's new, Status with dot (from `status().overall`, inside `Suspense` with a plain link as fallback), theme switch, account, "Open Taskonomy" to `https://dash.taskonomy.app/`. Current page gets `aria-current="page"`. The mark is the target-and-arrow from the Taskonomy logo; ask the user for the official file if it is not already available, and do not redraw it.
- [ ] **Step 2:** Theme switch with three choices, System, Light, Dark, each an icon with a spoken label. Render the selected state only after mount so server and browser markup match.
- [ ] **Step 3:** Below 768px the links sit in a `<details>` menu that closes on navigation and on Esc.
- [ ] **Step 4:** Footer columns. Help: Guides `/`, FAQ, Status, What's new, Contact. Taskonomy: `taskonomy.app`, Open Taskonomy. Legal: the three present links. Below: "Taskonomy, a product of Brain Gig LLC".
- [ ] **Step 5:** Browser check at all widths and themes, keyboard through header and menu; commit.

### Task 4: Search data and endpoint

**Files:** Modify `src/db/search.ts`. Create `src/lib/search/suggest.ts`, `src/app/api/search/route.ts`. Test `tests/db/search.test.ts`.

**Interfaces:**
- `type Hit = { kind: "guide" | "faq"; title: string; href: string; topic: string; snippet: string }`
- `suggest(db: Database, query: string, address: string): Promise<{ status: 200; hits: Hit[] } | { status: 429 }>`
- `GET /api/search?q=` answers `200 {hits}`, `429 {error}` or `500 {error}`, always `Cache-Control: no-store`.

- [ ] **Step 1: Write the failing tests.**

```ts
it("gives each result its topic and a plain line of text", async () => {
  const guide = (await searchContent(db, "terminal")).find((h) => h.kind === "guide");
  expect(guide?.topic).toBe("Time");
  expect(guide?.snippet).toContain("terminal");
  expect(guide?.snippet).not.toMatch(/[<>#*`\[\]]/);
});
it("does not record live typing", async () => {
  await suggest(db, "biomet", "1.1.1.1");
  expect(await db.select().from(searchLog)).toEqual([]);
});
it("ignores a query shorter than 2 letters", async () =>
  expect(await suggest(db, "b", "1.1.1.1")).toEqual({ status: 200, hits: [] }));
it("stops at 120 a minute for one visitor", async () => {
  for (let i = 0; i < 120; i++) await suggest(db, "biomet", "2.2.2.2");
  expect(await suggest(db, "biomet", "2.2.2.2")).toEqual({ status: 429 });
  expect((await suggest(db, "biomet", "3.3.3.3")).status).toBe(200);
});
```

- [ ] **Step 2:** `npx vitest run tests/db/search.test.ts` — expect FAIL.
- [ ] **Step 3:** Add `topic` (join `topics` for FAQs too) and `snippet` (`ts_headline` with empty `StartSel`/`StopSel`, about 20 words, markdown marks removed). `suggest` trims to 200 characters and uses `hit(db, "suggest:" + address, 120, 60_000)`. The route gets the address from `visitorAddress()` and turns a thrown error into 500 without details.
- [ ] **Step 4:** Tests PASS; commit.

### Task 5: Search behaviour rules and recording

**Files:** Create `src/lib/search/box.ts`, `src/lib/search/record.ts`, `src/app/search/actions.ts`. Test `tests/lib/search-box.test.ts`, `tests/db/search.test.ts`.

**Interfaces:**
- `moveActive(active: number, key: "ArrowDown" | "ArrowUp", count: number): number` (-1 means the box itself)
- `enterTarget(input: { query: string; active: number; hits: Hit[]; composing: boolean }): string | null`
- `isCurrent(responseQuery: string, boxValue: string): boolean`
- `opensSearch(event: { key: string; metaKey: boolean; ctrlKey: boolean }, mac: boolean, inTextArea: boolean): boolean`
- `record(db, query: string, address: string): Promise<void>`: counts results itself and writes one log row; at most 30 a minute per address.
- Server action `recordSearch(query: string): Promise<void>` calling `record`; never throws to the visitor.

- [ ] **Step 1: Write the failing tests.**

```ts
expect(moveActive(-1, "ArrowDown", 3)).toBe(0);
expect(moveActive(2, "ArrowDown", 3)).toBe(-1);
expect(moveActive(-1, "ArrowUp", 3)).toBe(2);
expect(moveActive(-1, "ArrowDown", 0)).toBe(-1);
const hits = [{ kind: "guide", title: "T", href: "/docs/a/b", topic: "A", snippet: "" }] as const;
expect(enterTarget({ query: "ti me", active: 0, hits: [...hits], composing: false })).toBe("/docs/a/b");
expect(enterTarget({ query: "ti me", active: -1, hits: [...hits], composing: false })).toBe("/search?q=ti%20me");
expect(enterTarget({ query: "時間", active: 0, hits: [...hits], composing: true })).toBeNull();
expect(isCurrent("time", "timer")).toBe(false);
expect(isCurrent("timer", " timer ")).toBe(true);
expect(opensSearch({ key: "k", metaKey: true, ctrlKey: false }, true, false)).toBe(true);
expect(opensSearch({ key: "k", metaKey: false, ctrlKey: true }, true, true)).toBe(false);
expect(opensSearch({ key: "k", metaKey: false, ctrlKey: true }, false, false)).toBe(true);
expect(opensSearch({ key: "k", metaKey: false, ctrlKey: true }, false, true)).toBe(false);
```

and in the database tests: `record(db, "biomet", a)` writes one row with `results: 2`; `record(db, "zzz", a)` writes `results: 0`; `record(db, " ", a)` writes nothing; the 31st call in a minute writes nothing.

- [ ] **Step 2:** Run both files — expect FAIL.
- [ ] **Step 3:** Implement to the signatures.
- [ ] **Step 4:** Tests PASS; commit.

### Task 6: Search box, search panel, results page

**Files:** Create `src/components/search/search-box.tsx`, `search/result-list.tsx`, `search/search-panel.tsx`. Modify `src/components/search-form.tsx` (remove once unused), `site-header.tsx`, `src/app/search/page.tsx`.

**Interfaces:**
- `<SearchBox query?: string autoFocus?: boolean>`: a GET form to `/search` with input `name="q"`, enhanced with live results.
- `<ResultRow hit: Hit active?: boolean>`: shared by the box and `/search`.
- `<SearchPanel>`: header button plus native `<dialog>` holding a `SearchBox`; hidden on `/`.

- [ ] **Step 1:** `SearchBox` follows the ARIA combobox pattern (`role="combobox"`, `aria-expanded`, `aria-activedescendant`, `role="listbox"`), 150ms debounce, aborts the older request, uses Task 5 functions. States and copy: "Searching…"; results; "Nothing found. Try fewer words." with "Open a ticket"; "Too many searches. Wait a minute."; "Search is not working. Use the full search page." A polite live region says the result count.
- [ ] **Step 2:** Recording: call `recordSearch` when a result is opened from the box, and once when the box closes or loses focus while nothing was found. Never when going to `/search`.
- [ ] **Step 3:** Panel animation 160ms; highlight slides between rows.
- [ ] **Step 4:** `/search` uses `SearchBox` and `ResultRow` with snippets; keep its rate limit and logging.
- [ ] **Step 5:** Browser check: type, arrows, Enter, Esc, `⌘K` from `/faq`, `⌘K` inside the contact message box, JavaScript off submits to `/search`, stop the database and confirm the failed state. Commit.

### Task 7: Home, not found, error

**Files:** Modify `src/db/content.ts`, `src/lib/content/cached.ts`, `src/app/page.tsx`, `not-found.tsx`, `error.tsx`. Create `src/components/topic-icon.tsx`. Test `tests/db/content.test.ts`.

**Interfaces:**
- `navTopics(db): Promise<{ slug: string; title: string; guides: { slug: string; title: string }[] }[]>` — published only, topics without guides left out, topic and guide order as today. Cached as `navTopics()`.
- `<TopicIcon slug: string>`: one lucide icon per slug in `TOPICS`, `BookOpen` for any other.

- [ ] **Step 1: Failing test:** `expect(await navTopics(db)).toEqual([{ slug: "time", title: "Time", guides: [{ slug: "biometric", title: "Biometric attendance devices" }] }])`.
- [ ] **Step 2:** Run it — FAIL; implement; PASS.
- [ ] **Step 3:** Home per the spec drawing: incident bar, heading (44px, 30px on phones), `SearchBox`, first 3 popular guides as links, topic columns with up to 3 titles and "All N guides" (no link text when 3 or fewer), "Still stuck?" panel. One entrance animation, 400ms in total, CSS only, content visible without it.
- [ ] **Step 4:** Not found and error pages get a `SearchBox` and a link home.
- [ ] **Step 5:** Browser check, commit.

### Task 8: Guide and topic pages

**Files:** Create `src/app/docs/layout.tsx`, `src/components/docs/sidebar.tsx`, `docs/toc.tsx`. Modify both pages under `src/app/docs/`, `rating.tsx`, `src/app/layout.tsx` (let docs be wider than `max-w-5xl`).

**Interfaces:** Consumes `navTopics()`, `headings(body): { text, id }[]`.

- [ ] **Step 1:** Three columns from 1280px, sidebar and article from 1024px, below that a "Browse guides" `<dialog>` drawer with "On this page" above the article. Current guide has `aria-current="page"` and the tint.
- [ ] **Step 2:** `toc.tsx` marks the current section with `IntersectionObserver`; plain links work without it.
- [ ] **Step 3:** Rating and related guides as blocks, then "Not solved? Open a ticket". Keep the breadcrumb and last-updated date.
- [ ] **Step 4:** Check a missing guide still answers 404: `curl -s -o /dev/null -w '%{http_code}' localhost:3000/docs/x/y` → `404`.
- [ ] **Step 5:** Browser check, including a 150-character unbroken word in a heading at 375px. Commit.

### Task 9: FAQ, status, what's new

**Files:** Modify the three pages, `open-target.tsx` only if the markup it targets changes.

- [ ] **Step 1:** FAQ: topic jump links, `<details>` rows with a chevron and 200ms open; `/faq#faq-<id>` still opens its row.
- [ ] **Step 2:** Status: large overall line from `headline()`, component rows with `StatusBadge`, incident history as a timeline.
- [ ] **Step 3:** What's new: dated timeline; `#update-<id>` anchors kept.
- [ ] **Step 4:** `npm test`, browser check, commit.

### Task 10: Sign in, contact, tickets

**Files:** Modify `src/app/login/**`, `contact/page.tsx`, `request/[token]/page.tsx`, `tickets/**` page files and `new/subject.tsx`, `src/components/conversation.tsx`, `file-picker.tsx`.

- [ ] **Step 1:** Sign in and contact as one centred panel. Form names, actions and field attributes unchanged.
- [ ] **Step 2:** My tickets: `RowLink` rows with a status `Badge`; empty state "No tickets yet. Search the guides, or open a ticket."
- [ ] **Step 3:** Conversation as a thread; internal notes stay dashed and labelled. File picker as a bordered drop area around the same input.
- [ ] **Step 4:** `npm test` passes unchanged; browser check `/login`, `/contact`, and signed-in pages if keys are present, with a very long subject and file name. Commit.

### Task 11: Team area

**Files:** Modify pages and forms under `src/app/admin/`.

- [ ] **Step 1:** Swap in `PageHeader`, `field`, `buttonClass`, `Badge`, `Panel`; a shared row of section links with `aria-current`. Layouts and behaviour unchanged.
- [ ] **Step 2:** `npm test && npm run lint && npx tsc --noEmit`; browser check if signed in. Commit.

### Task 12: Page transitions and final pass

**Files:** Modify `src/app/layout.tsx`, `globals.css`.

- [ ] **Step 1:** Read `node_modules/next/dist/docs/app/guides/view-transitions.md`; wrap the page content in React `<ViewTransition>` with a 180ms crossfade; header and footer stay still.
- [ ] **Step 2:** With reduced motion on, confirm nothing moves.
- [ ] **Step 3:** Run the `web-design-guidelines` skill on `src/app` and `src/components`; fix what it finds within this plan's scope.
- [ ] **Step 4:** `npm test && npm run lint && npm run build` — all pass.
- [ ] **Step 5:** Screenshot each public page at 375px and 1280px in both themes; commit.
