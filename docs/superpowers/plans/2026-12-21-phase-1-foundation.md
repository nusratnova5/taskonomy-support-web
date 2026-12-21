# Phase 1: Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Taskonomy customer can sign in to the new support site.

**Architecture:** One Next.js App Router app with its own PostgreSQL database. Identity comes from the Taskonomy app's Supabase Auth through `@supabase/ssr` cookie sessions. The support database holds only a copy of user id, name, email, and the list of support agents.

**Tech Stack:** Next.js 16, React 19, TypeScript 5, Tailwind 4, Drizzle ORM + `pg`, PostgreSQL 18, `@supabase/ssr`, `zod` 4, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-21-taskonomy-support-design.md`

## Global Constraints

- Node 26 and npm. Docker is not installed here; local development uses the running Homebrew PostgreSQL on port 5432. The Docker image belongs to phase 5.
- Pin `typescript@^5` (7.x is not used).
- The support site stores no passwords.
- Never use the Supabase service role key.
- Never write to, or change the schema of, the app's Supabase database.
- Secrets live only in `.env.local`, which git ignores. `.env.example` holds names with empty values.
- Copy colours and the Figtree font from `../braingigllc-crm-v2/src/styles.css` (lines 505-640). Light and dark, mobile first, WCAG 2.1 AA.
- Footer links: `https://taskonomy.app/privacy`, `/terms`, `/refund`.
- English only.
- `../braingigllc-crm-v2` is read-only reference.

## Review Focus

1. A customer with two-step sign-in enters only the password: they must not count as signed in (Task 4).
2. `?next=` points to another website: the redirect stays on this site (Task 3).
3. Someone asks for an email code for an address with no account: no account is created (Task 3).
4. An expired or reused email link, or a cancelled Google sign-in: a readable message on `/login` (Task 3).
5. Supabase is unreachable: public pages still load and the visitor is treated as signed out (Task 3).

## File Structure

```
src/app/layout.tsx, page.tsx, globals.css     shell, home placeholder, theme
src/app/login/page.tsx, login-form.tsx        password, email code, Google
src/app/login/verify/page.tsx                 two-step code
src/app/auth/callback/route.ts                Google and email link return
src/app/tickets/page.tsx                      signed-in placeholder
src/app/admin/page.tsx                        agents-only placeholder
src/components/site-header.tsx, site-footer.tsx
src/lib/env.ts                                validated settings
src/lib/auth/redirect.ts, assurance.ts        pure rules
src/lib/auth/session.ts                       who is signed in
src/lib/supabase/browser.ts, server.ts
src/proxy.ts                                  refreshes the session cookie
src/db/schema.ts, client.ts, users.ts, agents.ts
scripts/add-admin.ts                          first admin
tests/                                        mirrors src/lib and src/db
```

---

### Task 1: Project and site shell

**Files:** Create the Next.js project in the repository root (keep `docs/`), `src/lib/env.ts`, header, footer, home page, theme, `.env.example`, `.gitignore`, `vitest.config.ts`. Test: `tests/lib/env.test.ts`.

**Interfaces:**
- Produces: `readEnv(source: Record<string, string | undefined>): Env` where `Env = { databaseUrl: string; supabaseUrl: string; supabaseKey: string; siteUrl: string }`, read from `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`. Scripts `npm run dev|build|lint|test`. Import alias `@/*` for `src/*`.

- [ ] **Step 1:** `git init`, then scaffold in a temporary folder with `create-next-app@16` (TypeScript, Tailwind, ESLint, App Router, `src/`, alias `@/*`, npm) and move it into the repository root without overwriting `docs/`. Install `vitest` and `zod`; set `typescript@^5`.
- [ ] **Step 2:** Write the failing test.

```ts
const full = { DATABASE_URL: "postgres://localhost/x", NEXT_PUBLIC_SUPABASE_URL: "https://a.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "k", NEXT_PUBLIC_SITE_URL: "http://localhost:3000" };
it("returns the four settings", () => expect(readEnv(full).supabaseKey).toBe("k"));
it("names the missing setting", () =>
  expect(() => readEnv({ ...full, DATABASE_URL: "" })).toThrow(/DATABASE_URL/));
```

- [ ] **Step 3:** Run `npm test`. Expected: FAIL, `readEnv` not found.
- [ ] **Step 4:** Implement `readEnv` with a zod schema. Call it lazily, never at import time, so `npm run build` works without secrets.
- [ ] **Step 5:** Build the theme (tokens above, `next-themes`), header (logo from `../braingigllc-crm-v2/public/brand`, "Sign in", theme switch, link to taskonomy.app), footer (legal links) and home page with the heading "How can we help?".
- [ ] **Step 6:** Run `npm test && npm run lint && npm run build`. Expected: all pass. Open `http://localhost:3000` at 375px and desktop width, in light and dark.
- [ ] **Step 7:** Commit: `feat: project setup and site shell`.

### Task 2: Database, users and agents

**Files:** Create `src/db/schema.ts`, `client.ts`, `users.ts`, `agents.ts`, `drizzle.config.ts`, `scripts/add-admin.ts`, `drizzle/` migrations. Test: `tests/db/users.test.ts`, `tests/db/agents.test.ts`.

**Interfaces:**
- Consumes: `readEnv`.
- Produces:
  - Tables `users(id uuid pk, email text not null, name text, created_at, updated_at)` and `agents(email text pk, role text not null check in ('agent','admin'), created_at)`.
  - `getDb(): Database`
  - `upsertUser(db: Database, u: { id: string; email: string; name: string | null }): Promise<void>`
  - `addAgent(db: Database, email: string, role: AgentRole): Promise<void>`
  - `getAgentRole(db: Database, email: string): Promise<AgentRole | null>` with `AgentRole = "agent" | "admin"`
  - Emails are stored trimmed and lower-case.
  - `npm run db:migrate`, `npm run admin:add -- person@example.com`

- [ ] **Step 1:** Run `createdb taskonomy_support && createdb taskonomy_support_test`. Install `drizzle-orm pg` and dev `drizzle-kit @types/pg tsx`. Tests use `TEST_DATABASE_URL` (default `postgres://localhost:5432/taskonomy_support_test`), migrate once, and empty tables between tests.
- [ ] **Step 2:** Write the failing tests.

```ts
it("updates the same user instead of adding a second row", async () => {
  await upsertUser(db, { id, email: "A@x.com", name: "A" });
  await upsertUser(db, { id, email: "a@x.com", name: "B" });
  expect(await db.select().from(users)).toMatchObject([{ email: "a@x.com", name: "B" }]);
});
it("finds an agent whatever the letter case", async () => {
  await addAgent(db, " Boss@X.com ", "admin");
  expect(await getAgentRole(db, "boss@x.com")).toBe("admin");
});
it("returns null for a customer", async () => expect(await getAgentRole(db, "c@x.com")).toBeNull());
```

- [ ] **Step 3:** Run `npm test`. Expected: FAIL, modules not found.
- [ ] **Step 4:** Implement the schema, the three functions, the migration and `scripts/add-admin.ts` (calls `addAgent(db, argv email, "admin")`, exits 1 with a usage line if no email).
- [ ] **Step 5:** Run `npm test && npm run db:migrate`. Expected: PASS, both tables created.
- [ ] **Step 6:** Commit: `feat: support database with users and agents`.

### Task 3: Sign-in

**Files:** Create `src/lib/auth/redirect.ts`, `session.ts`, `src/lib/supabase/browser.ts`, `server.ts`, `src/proxy.ts`, `src/app/login/page.tsx`, `login-form.tsx`, `src/app/auth/callback/route.ts`, `src/app/tickets/page.tsx`. Modify header. Test: `tests/lib/redirect.test.ts`, `tests/lib/session.test.ts`.

**Interfaces:**
- Consumes: `readEnv`, `getDb`, `upsertUser`.
- Produces:
  - `safeNext(value: string | null): string`, a path on this site, default `/tickets`.
  - `type SessionUser = { id: string; email: string; name: string | null }`
  - `toSessionUser(load: () => Promise<User | null>): Promise<SessionUser | null>`
  - `getSessionUser(): Promise<SessionUser | null>`, verified with `supabase.auth.getUser()`, never `getSession()`.
  - `requireUser(next: string): Promise<SessionUser>`, redirects to `/login?next=...`.

- [ ] **Step 1:** Install `@supabase/ssr @supabase/supabase-js`. Write the failing tests.

```ts
it.each(["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "", null])(
  "rejects %s", (v) => expect(safeNext(v)).toBe("/tickets"));
it("keeps a local path", () => expect(safeNext("/tickets/new?topic=a")).toBe("/tickets/new?topic=a"));

it("treats an unreachable auth service as signed out", async () =>
  expect(await toSessionUser(async () => { throw new Error("network"); })).toBeNull());
it("ignores a user without an email", async () =>
  expect(await toSessionUser(async () => ({ id: "1" }) as User)).toBeNull());
it("reads the name from full_name", async () =>
  expect((await toSessionUser(async () => ({ id: "1", email: "a@x.com",
    user_metadata: { full_name: "A" } }) as unknown as User))?.name).toBe("A"));
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL, modules not found.
- [ ] **Step 3:** Implement the functions, Supabase clients and `proxy.ts` (session refresh only; access checks stay in pages). `getSessionUser` calls `upsertUser`; a database error there is logged and does not sign the user out.
- [ ] **Step 4:** Build `/login`, calling Supabase from the browser so its rate limits apply per visitor:
  - Password: `signInWithPassword`. Link "Forgot password?" to `https://taskonomy.app/auth`.
  - Email code: `signInWithOtp` with `shouldCreateUser: false` and `emailRedirectTo` = `/auth/callback`, then `verifyOtp({ type: "email" })`. Always show "If that address has an account, we have sent a code."
  - Google: `signInWithOAuth` with `redirectTo` = `/auth/callback?next=...`.
  - `/login?error=link` shows "That sign-in link did not work. Please try again."
- [ ] **Step 5:** Build the callback: `exchangeCodeForSession`, redirect to `safeNext(next)`; a missing code or an error goes to `/login?error=link`. `/tickets` calls `requireUser("/tickets")` and shows "No tickets yet". Header shows the name and "Sign out".
- [ ] **Step 6:** Run `npm test && npm run lint && npm run build`. Expected: PASS. With no session, `/tickets` redirects to `/login?next=%2Ftickets`, and `/auth/callback` with no code lands on `/login?error=link`.
- [ ] **Step 7:** Commit: `feat: sign in with Taskonomy accounts`.

### Task 4: Two-step sign-in and agent area

**Files:** Create `src/lib/auth/assurance.ts`, `src/app/login/verify/page.tsx`, `src/app/admin/page.tsx`, `README.md`. Modify `session.ts`. Test: `tests/lib/assurance.test.ts`.

**Interfaces:**
- Consumes: `getSessionUser`, `requireUser`, `getAgentRole`, `safeNext`.
- Produces:
  - `needsSecondStep(level: { currentLevel: string | null; nextLevel: string | null }): boolean`
  - `requireAgent(): Promise<SessionUser & { role: AgentRole }>`, calls `notFound()` for non-agents.
  - `getSessionUser` returns `null` while a second step is pending, or if the level cannot be read.

- [ ] **Step 1:** Write the failing test.

```ts
it.each([
  [{ currentLevel: "aal1", nextLevel: "aal2" }, true],
  [{ currentLevel: "aal2", nextLevel: "aal2" }, false],
  [{ currentLevel: "aal1", nextLevel: "aal1" }, false],
  [{ currentLevel: null, nextLevel: null }, true],
])("%o -> %s", (level, expected) => expect(needsSecondStep(level)).toBe(expected));
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the rule, apply it in `getSessionUser` using `auth.mfa.getAuthenticatorAssuranceLevel()`, and send pending users from `requireUser` to `/login/verify?next=...`.
- [ ] **Step 4:** Build `/login/verify`: `mfa.listFactors()`, first TOTP factor, `mfa.challengeAndVerify({ factorId, code })`, then `safeNext(next)`. Build `/admin` with `requireAgent()`. Write setup steps in `README.md`.
- [ ] **Step 5:** Run `npm test && npm run lint && npm run build`. Expected: PASS.
- [ ] **Step 6:** Commit: `feat: two-step sign-in and agent area`.
- [ ] **Step 7 (needs the owner's Supabase settings in `.env.local`):** Verify in a browser: password, email code and Google sign-in; an account with two-step sign-in cannot open `/tickets` before the code; `/admin` is "not found" for a customer and opens after `npm run admin:add`. The owner types all passwords and codes. Record any item not verified.

## Not yet verified

Task 4 step 7 (password, email code, two-step and team-area checks in a browser) has not been run: it needs the Supabase settings.

Changed after phase 1 was built: Google sign-in was removed, so the steps above that mention Google no longer apply.
