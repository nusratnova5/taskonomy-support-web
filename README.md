# taskonomy-support-web

Support site for [Taskonomy](https://taskonomy.app). Next.js and PostgreSQL.
Plans are in `docs/superpowers/`.

## Run it locally

Needs Node 26 and a running PostgreSQL.

```bash
npm install
createdb taskonomy_support
createdb taskonomy_support_test
cp .env.example .env.local
```

Fill in `.env.local`:

| Name | Value |
|---|---|
| `DATABASE_URL` | `postgres://localhost:5432/taskonomy_support` |
| `AUTH_SECRET` | a long random value: `openssl rand -base64 32` |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` |

Email and file storage settings are explained in `.env.example`. Set `SMTP_URL` and
`MAIL_FROM` before launch: without them nobody can confirm a new account or reset a
password, nobody is told about replies, and the contact form cannot send its private
link. In development the email is printed in the terminal instead.

People create their own account at `/signup`. A team address added with `admin:add`
gets the team area once that person has signed up and confirmed it.

## Live chat

A chat button on the public pages lets visitors and customers talk to an AI assistant that
answers from the guides and FAQs. When it cannot, it says the team will be back shortly,
the chat becomes a ticket, and the team answers in **Chats** (`/team/chats`). A team member
can switch **Let AI continue** on for a chat; it is off after a handoff.

Set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) to turn the assistant on. Without a key
every chat goes straight to the team. Google's free tier has low limits and may use prompts
to improve its products; chat text is sent with email addresses and phone numbers masked.
Chat messages are delivered live over Server-Sent Events and Postgres `LISTEN/NOTIFY`, so
a proxy in front must not buffer `text/event-stream` responses (the Caddy setup in `deploy/`
does not). Chats the assistant handled that never became a ticket are deleted after 30 days.

Requests are limited per visitor, so the site must run behind a proxy that sets
`x-real-ip`. The contact form also accepts the last address in `x-forwarded-for`; the
per-visitor limit on sign-in does not.
A CAPTCHA is not built in; add one if the form is abused.

```bash
npm run db:migrate
npm run content:import
npm run admin:add -- you@example.com
npm run dev
```

To add an agent without admin rights: `npm run admin:add -- person@example.com agent`.

To take someone off the team: `npm run admin:remove -- you@example.com`.

Deployment, backups and restore: [docs/deployment.md](docs/deployment.md).

## Checks

```bash
npm test
npm run lint
npm run build
```
