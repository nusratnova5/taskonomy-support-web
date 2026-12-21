# Own sign-in: remove Supabase

Date: 21 December 2026. Status: waiting for approval.

## Intent

The support site is independent and runs on its own PostgreSQL. Nothing in it connects
to Supabase. People sign in with an email and password created on the support site.

This replaces the sign-in and account parts of
`2026-12-21-taskonomy-support-design.md`.

## Goals

- Sign-up, email verification, sign-in, sign-out, forgot password and change password.
- Accounts, password hashes and sessions are stored in the support database.
- Tickets, contact form, team area, roles and access rules behave as they do now.
- No Supabase package, setting, code or instruction remains in the running site.

## Not included

- Google or any other social sign-in, email codes, passkeys.
- Copying Taskonomy accounts, passwords or two-step setups.
- Copying data from the Supabase database. The local database starts with its own.
- Showing a customer's workspace, plan or role on new tickets.
- Attaching earlier contact-form tickets to a new account.

## Approaches

| Option | Trade-off | Result |
|---|---|---|
| Email code only | No passwords to protect; needs email for every sign-in | Not chosen |
| Email and password | Familiar; more screens and more to secure | **Chosen by you** |

How to build it (my proposal):

| Option | Trade-off | Result |
|---|---|---|
| Better Auth library | One new dependency; covers hashing, verification, reset, sessions and two-step on Postgres with Drizzle | **Proposed** |
| Our own code | No dependency; we write and maintain the security-sensitive parts | Not proposed |

## Behaviour

**Customers**

- Sign up with name, email and password (at least 10 characters).
- A link sent by email confirms the address. No sign-in works before that. The confirm
  page asks for the password, so clicking an email caused by someone else's sign-up
  does not activate their account. (Added while planning.)
- "Forgot password" sends a link that works once and expires after 1 hour. Using it
  signs out every other session.
- A session lasts 7 days and is renewed while used.
- Sign-up, sign-in and reset never reveal whether an address already has an account.
- Failed sign-ins and emails sent are rate limited, per address and per visitor.

**Team**

- Membership stays a list of email addresses (`agents`), managed as now. An address
  counts only once its account has confirmed it, so nobody can take a team role by
  signing up with a colleague's address.
- To start: `npm run admin:add -- you@example.com`, then sign up with that address.
- An authenticator-app second step is optional, set up from the account menu, with
  one-time backup codes. (My proposal: `/admin` shows every customer's tickets.)

**Tickets**

- The workspace field leaves the new-ticket form. The team queue loses the plan filter,
  and the ticket page shows no workspace, plan or role.
- The three workspace columns stay in the database, unused, so nothing is destroyed.

**Pages**

`/signup`, `/login`, `/login/verify` (second step), `/forgot-password`,
`/reset-password` and a small `/account` page (password, second step), all in the
current design.

## Constraints

- Sign-in needs working email on the live site: set `SMTP_URL` and `MAIL_FROM` before
  launch. In development the message is printed in the terminal.
- One new setting: `AUTH_SECRET`, a long random value. `NEXT_PUBLIC_SITE_URL` stays.
  The two Supabase settings are removed, also from Docker and the example files.
- New tables arrive as a migration, with row level security like the others.
- Ticket ownership stays by account ID, so ticket access rules do not change.
- Tickets made with a Supabase account keep their old ID and will not show under a new
  account. The local database has no tickets.

## Testing

- Unverified accounts cannot reach tickets or the team area.
- A reset link works once and not after expiry.
- A team address grants nothing before it is confirmed.
- A customer cannot open another customer's ticket.
- With the second step on, a password alone does not open a session.
- Existing tests pass; Supabase-specific ones are replaced.

## Left to the builder

Table and file layout, email wording, exact rate limit numbers, screen details.
