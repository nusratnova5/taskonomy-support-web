# Phase 2: Help Centre Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** The existing guides and FAQs are live, searchable and editable by the team.

**Architecture:** Content lives in PostgreSQL as Markdown. Public reads are cached with `use cache` and tag `content`; team actions call `updateTag("content")`. Search is PostgreSQL full-text on generated columns.

**Tech Stack:** As phase 1, plus `react-markdown`, `remark-gfm`.

**Spec:** `docs/superpowers/specs/2026-12-21-taskonomy-support-design.md` (sections 4.1, 4.4, 8)

## Global Constraints

- Public pages, search, sitemap and ratings only ever see `published` content.
- Every team action calls `requireAgent()` itself and writes to the audit log.
- Markdown is rendered without raw HTML.
- The importer never overwrites a row that already exists.
- Guides that contradict taskonomy.app/pricing are imported as drafts: `modules-unavailable`, `payslips`, `loans`, `plans-billing`.
- FAQ answers come from the live taskonomy.app/faq.
- Building the site needs the database, because public pages are pre-rendered.

## Review Focus

1. A draft guide opened by its address, searched for, or rated: not found.
2. A search with quotes, symbols, SQL or nothing at all: a normal results page.
3. Guide text containing `<script>` or a `javascript:` link: shown harmlessly.
4. A second guide with the same address: a message, not a crash.
5. The importer run again after the team edited a guide: the edit stays.

---

### Task 1: Content tables and import
**Files:** `src/db/schema.ts`, `src/db/content-admin.ts`, `src/lib/content/slug.ts`, `parse-guides.ts`, `content/guides.md`, `content/faqs.json`, `scripts/import-content.ts`, `src/db/import.ts`. Tests: `tests/lib/parse-guides.test.ts`, `tests/db/import.test.ts`.
**Produces:** tables `topics`, `articles`, `faqs`, `article_ratings`, `search_log`, `audit_log`; `slugify(text): string`; `parseGuides(markdown): { topic: string; guides: { slug; title; body }[] }[]`; `importContent(db, guides, faqs): Promise<{ guides: number; faqs: number }>`; `npm run content:import`.
- [ ] Failing tests: every `###` heading with its id becomes a guide; importing twice adds nothing and keeps an edit; the four listed guides are drafts.
- [ ] Implement, migrate, import. Expected: 12 topics, 34 guides.
- [ ] Commit.

### Task 2: Public pages
**Files:** `src/db/content.ts`, `src/lib/content/cached.ts`, `headings.ts`, `src/components/markdown.tsx`, `search-form.tsx`, `src/app/page.tsx`, `docs/[topic]/page.tsx`, `docs/[topic]/[guide]/page.tsx`, `faq/page.tsx`, `sitemap.ts`, `robots.ts`. Tests: `tests/db/content.test.ts`, `tests/lib/markdown.test.ts`.
**Produces:** `listTopics(db)`, `getTopic(db, slug)`, `getArticle(db, topicSlug, slug)`, `popularArticles(db, limit)`, `listFaqs(db)`, `publishedPaths(db)`.
- [ ] Failing tests: drafts absent from all five reads; `<script>` and `javascript:` come out inert.
- [ ] Implement. Guide page shows breadcrumbs, contents (two or more `##`), last updated, related guides.
- [ ] Commit.

### Task 3: Search and ratings
**Files:** `src/db/search.ts`, `src/db/ratings.ts`, `src/app/search/page.tsx`, `docs/[topic]/[guide]/rating.tsx`, `actions.ts`. Tests: `tests/db/search.test.ts`, `tests/db/ratings.test.ts`.
**Produces:** `searchContent(db, query): Promise<Hit[]>` (prefix match on each word), `logSearch(db, query, results)`, `rateArticle(db, articleId, visitor, helpful): Promise<boolean>`.
- [ ] Failing tests: "biomet" finds the biometric guide; symbols and empty input return `[]` without error; drafts never match; a visitor's second vote replaces the first; a draft cannot be rated.
- [ ] Implement. Visitor id is a random httpOnly cookie set on first vote.
- [ ] Commit.

### Task 4: Team editor
**Files:** `src/db/content-admin.ts`, `src/app/admin/content/**`. Tests: `tests/db/content-admin.test.ts`, `tests/lib/content-actions.test.ts`.
**Produces:** `saveArticle`, `deleteArticle`, `saveFaq`, `deleteFaq`, `saveTopic`, `deleteTopic` returning `{ error: string } | { id: number }`; server actions of the same purpose.
- [ ] Failing tests: duplicate address returns a message; a topic with content cannot be deleted; a non-agent is refused and nothing changes; each change is in the audit log.
- [ ] Implement list and edit pages, with a preview of the saved text.
- [ ] Commit.

### Task 5: Verify and review
- [ ] Sign in against a local stand-in for Supabase Auth (test values only) and use the editor in the browser.
- [ ] One independent review; fix findings.

## Left for later (from the phase 2 review)

- Phase 5: rate limits for votes and searches (a script can inflate "Popular guides"), and pruning of the search log.
- Missing guides show "Page not found" but answer with status 200, because the page is already streaming.
