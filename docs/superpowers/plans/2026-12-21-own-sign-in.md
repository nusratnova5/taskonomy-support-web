# Own Sign-in Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Supabase with email and password accounts stored in the site's own PostgreSQL.

**Architecture:** Better Auth runs inside the Next.js app with its Drizzle adapter, reusing the `users` table. Pages and actions keep calling `getSessionUser`, `requireUser` and `requireAgent`, so ticket access rules do not change.

**Tech Stack:** Next.js 16, Drizzle, PostgreSQL, Better Auth 1.7, Vitest, `qrcode`.

**Spec:** `docs/superpowers/specs/2026-12-21-own-sign-in-design.md`

## Global Constraints

- Next.js differs from training data: read `node_modules/next/dist/docs/` before using an API.
- Better Auth: check each option and import against the installed package's types before use.
- Password minimum 10 characters. Reset link: one use, 1 hour. Session 7 days, renewed while used.
- Sign-up, sign-in and reset never reveal whether an address has an account.
- Settings: `AUTH_SECRET` (32+ characters), `NEXT_PUBLIC_SITE_URL`, `DATABASE_URL`.
- Every table has `.enableRLS()`. The three workspace columns on `tickets` stay.
- Tests run on `taskonomy_support_test`. Never run anything against the Supabase database.
- Work on branch `own-sign-in`.

## Review Focus

- Someone signs up with a colleague's address and the colleague clicks the email: the account must not become usable (Task 2, confirm needs the password).
- The real owner of a pre-registered address uses "Forgot password": they get the account, the other password stops working (Task 2).
- Email typed with capitals or spaces: same account, same team role (Task 2).
- An expired or already used confirm or reset link: a readable message and a way to ask again (Task 3).
- `?next=//evil.com` on any sign-in page: stays on this site (Task 3).

---

### Task 1: Drop workspace, plan and role

**Files:**
- Delete: `src/lib/workspace.ts`
- Modify: `src/app/tickets/actions.ts`, `src/app/tickets/new/page.tsx`, `src/db/tickets.ts`, `src/db/agent-tickets.ts`, `src/app/admin/page.tsx`, `src/app/admin/tickets/[id]/page.tsx`, `src/lib/tickets/rules.ts`
- Test: `tests/db/{tickets,ticket-actions,attachments,team-actions}.test.ts`, `tests/lib/notices.test.ts`

**Interfaces:**
- Produces: `createTicket(db, user, { topicId, subject, body, priority, attachments })`; `QueueFilter = { status?, priority?, topicId?, assignee? }`. `Workspace` type and the plan list function are gone.

- [ ] **Step 1:** In the tests, remove `workspace` from ticket inputs, the `@/lib/workspace` mock, the plan filter assertion and the `toWorkspaces` test. In `ticket-actions.test.ts` assert the saved ticket matches `{ workspaceName: null, workspacePlan: null, workspaceRole: null }` even when the form sends `workspace`.
- [ ] **Step 2:** `npm test` — expect that assertion to fail.
- [ ] **Step 3:** Remove the workspace field, lookup, filter and the three rows on the team ticket page.
- [ ] **Step 4:** `npm test && npx tsc --noEmit` — pass.
- [ ] **Step 5:** Commit `refactor: drop workspace details from tickets`.

### Task 2: Accounts in Postgres

**Files:**
- Create: `src/lib/auth/server.ts`, `src/lib/auth/confirm.ts`, `src/lib/mail/account.ts`, `src/app/api/auth/[...all]/route.ts`, `drizzle/0005_*.sql` (generated)
- Modify: `src/db/schema.ts`, `tests/db/helpers.ts`, `package.json`
- Test: `tests/db/auth.test.ts`

**Interfaces:**
- Produces:
  - `getAuth()` — one lazily built instance, so `npm run build` needs no database.
  - `createAuth(db: Database, options: { secret: string; siteUrl: string; send: (mail: Mail) => Promise<void> })` — what tests use.
  - `confirmEmail(auth, db, token: string, password: string): Promise<"ok" | "bad-link" | "bad-password">`
  - Email links: `${siteUrl}/verify-email?token=…` and `${siteUrl}/reset-password?token=…`.

- [ ] **Step 1:** `npm install better-auth` (plus `@better-auth/drizzle-adapter` if `better-auth/adapters/drizzle` is not exported).
- [ ] **Step 2:** Write `tests/db/auth.test.ts`, collecting sent mail in an array:
  - `signs up without a session`: sign-up returns no token; one mail to the address with a `/verify-email?token=` link.
  - `refuses sign-in before confirmation` (rejects, no session row).
  - `confirming needs the password`: wrong password → `"bad-password"`, `emailVerified` stays false; right one → `"ok"`, sign-in works.
  - `answers the same for a taken address`: second sign-up resolves like the first; the mail says an account exists and has no confirm link.
  - `reset proves the mailbox`: on an unconfirmed account, reset → `emailVerified` true, old password fails, new works, old sessions deleted, same token fails a second time.
  - `rejects a 9 character password`.
  - `treats " Ann@X.com " as ann@x.com`.
  - `limits attempts per address`: the 11th sign-in for one address within 15 minutes is refused with status 429.
- [ ] **Step 3:** `npm test -- tests/db/auth.test.ts` — fails, module missing.
- [ ] **Step 4:** Schema. Add to `users`: `emailVerified` (boolean, default false), `image` (text), `twoFactorEnabled` (boolean, default false), and a unique index on `email`. Add `sessions`, `accounts`, `verifications`, `twoFactors`, `rateLimits` with uuid ids and the fields `getAuthTables` (`better-auth/db`) reports for this config; `sessions.userId`, `accounts.userId`, `twoFactors.userId` cascade on delete. Add them to the truncate list. Run `npm run db:generate`.
- [ ] **Step 5:** `createAuth`: `secret`, `baseURL: siteUrl`; adapter with an explicit model-to-table `schema` map; `advanced.database.generateId: "uuid"`; `emailAndPassword` `{ enabled, minPasswordLength: 10, requireEmailVerification: true, revokeSessionsOnPasswordReset: true, resetPasswordTokenExpiresIn: 3600 }`; `onExistingUserSignUp` sends the "you already have an account" mail; `onPasswordReset` sets `emailVerified` true; `emailVerification.autoSignInAfterVerification: false`, `sendOnSignIn: true`; `session` 7 days / `updateAge` 1 day; `rateLimit` `{ enabled: true, storage: "database" }`; `advanced.ipAddress.ipAddressHeaders` matching `src/lib/visitor.ts` and `deploy/Caddyfile`; plugins `twoFactor({ issuer: "Taskonomy Support" })`, then `nextCookies()` last. `getAuth()` passes `sendMail`.
- [ ] **Step 6:** Per-address limits with the existing `hit()`: a `hooks.before` on `/sign-in/email` (`signin:<email>`, 10 per 15 minutes), and every account mail (`mail:<email>`, 3 per hour). Mail is sent without `await`.
- [ ] **Step 7:** `confirmEmail`: read the email from the verified token (`better-auth/crypto` or `jose`), check the password against the `credential` account with `(await auth.$context).password.verify`, then `auth.api.verifyEmail`.
- [ ] **Step 8:** Route handler passes GET and POST to `getAuth().handler`.
- [ ] **Step 9:** `npm test` — all pass, including `rls.test.ts`.
- [ ] **Step 10:** Commit `feat: email and password accounts in the support database`.

### Task 3: Switch the site over

**Files:**
- Create: `src/lib/auth/client.ts`, `src/app/signup/`, `src/app/verify-email/`, `src/app/forgot-password/`, `src/app/reset-password/`
- Modify: `src/lib/auth/{session,actions}.ts`, `src/proxy.ts`, `src/app/login/**`, `src/app/robots.ts`, `src/lib/env.ts`, `src/instrumentation-node.ts` (if it names settings)
- Delete: `src/lib/supabase/`, `src/app/auth/callback/`, `src/lib/auth/{assurance,email-code,session-user}.ts`, `src/db/users.ts`, `src/lib/deadline.ts` if unused, and their tests
- Test: `tests/lib/access.test.ts`, `tests/lib/env.test.ts`
- Modify: `package.json` (uninstall `@supabase/ssr`, `@supabase/supabase-js`)

**Interfaces:**
- Consumes: `getAuth()`, `confirmEmail`.
- Produces: `SessionUser = { id: string; email: string; name: string | null }`; `getSessionUser()`, `requireUser(next)`, `requireAgent()` with unchanged signatures. `readSession` and `secondStepPending` are gone. `readEnv` returns `{ databaseUrl, authSecret, siteUrl }`.

- [ ] **Step 1:** Rewrite `access.test.ts` with `getAuth` mocked: no session → `redirect:/login?next=%2Ftickets`; unconfirmed user → signed out; lookup throws → signed out; customer → `requireAgent` is `not-found`; agent → opens. Rewrite `env.test.ts`: names a missing `DATABASE_URL`, rejects an `AUTH_SECRET` under 32 characters.
- [ ] **Step 2:** Run both — fail.
- [ ] **Step 3:** `session.ts` uses `getAuth().api.getSession({ headers: await headers(), query: { disableRefresh: true } })`. `signOut` calls `auth.api.signOut`. `proxy.ts` does the renewal: only when `getSessionCookie(request)` exists, call `getSession` with `returnHeaders` and copy `set-cookie`.
- [ ] **Step 4:** Pages, in the current centred-panel style and `field`/`button` classes:
  - `/login`: email and password; links to sign up and forgot password. Unconfirmed: "Confirm your email first. We have sent you a new link."
  - `/signup`: name, email, password; then "Check your email for a link to confirm your address."
  - `/verify-email`: password form calling `confirmEmail` in a server action; on success go to `/login`.
  - `/forgot-password`: always "If that address has an account, we have sent a link."
  - `/reset-password`: new password, then `/login`.
  - `/login/verify`: authenticator code or backup code, reached when sign-in answers `twoFactorRedirect`.
  - Every `next` goes through `safeNext`. A bad or expired token shows a message with a link to ask again.
- [ ] **Step 5:** Delete the Supabase code and packages; `readEnv` as above.
- [ ] **Step 6:** `npm test && npx tsc --noEmit && npm run lint && npm run build` — pass.
- [ ] **Step 7:** Browser check with `npm run dev` (add `AUTH_SECRET` to `.env.local`, run `npm run db:migrate`): sign up, open the link printed in the terminal, confirm, sign in, open a ticket, sign out, reset password, open a used link, try `/login?next=//evil.com`. At 375px and 1280px.
- [ ] **Step 8:** Commit `feat: sign in without Supabase`.

### Task 4: Account page and second step

**Files:**
- Create: `src/app/account/page.tsx`, `src/app/account/forms.tsx`
- Modify: `src/components/account-menu.tsx`, `src/app/robots.ts`, `package.json` (`qrcode`)
- Test: `tests/db/two-factor.test.ts`

**Interfaces:**
- Consumes: `createAuth`, `requireUser`, `getAgentRole`.

- [ ] **Step 1:** Tests: after enabling and verifying a code, sign-in answers `twoFactorRedirect` and creates no session; a backup code works once; disabling needs the password.
- [ ] **Step 2:** Run; fix configuration until they pass.
- [ ] **Step 3:** `/account`: change password (signs out other sessions) for everyone. For team members only: turn the second step on (password, QR code and typed key, confirm one code, show backup codes once) or off. Account menu gets an "Account" link.
- [ ] **Step 4:** `npm test && npm run lint && npm run build`, then repeat the setup in the browser.
- [ ] **Step 5:** Commit `feat: account page and authenticator second step`.

### Task 5: Settings, deployment and documents

**Files:**
- Modify: `.env.example`, `.env.production.example`, `Dockerfile`, `compose.yaml`, `README.md`, `docs/deployment.md`, `CLAUDE.md` (the `supabase` skill line), `src/db/housekeeping.ts`, comments in `src/db/schema.ts` and `tests/db/rls.test.ts`
- Test: `tests/db/housekeeping.test.ts`

- [ ] **Step 1:** Test: housekeeping deletes expired sessions and verifications and keeps live ones. Run — fails.
- [ ] **Step 2:** Add the two deletes; run — passes.
- [ ] **Step 3:** Remove the Supabase build arguments and settings; add `AUTH_SECRET: ${AUTH_SECRET:?}` to the compose environment; document `openssl rand -base64 32`, the SMTP requirement, and `admin:add` followed by sign-up.
- [ ] **Step 4:** `grep -rniI supabase src tests scripts deploy Dockerfile compose.yaml .env*.example README.md package.json docs/deployment.md` — no matches.
- [ ] **Step 5:** `npm test && npm run lint && npm run build` — pass. Commit `docs: run without Supabase`.
