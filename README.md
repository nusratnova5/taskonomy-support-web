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

## Community

Customers choose for each ticket whether it is private (the default) or public. Public
tickets are listed at `/community`, where anyone can read them and signed-in customers can
reply and like. Private tickets are seen only by the customer who asked and the team.

The team answers both kinds in the same inbox, where public tickets are marked. To deal
with spam, remove a reply from the conversation, make a ticket private under its details,
or block the customer: that takes everything they posted off the community page until they are
unblocked. A private ticket can never be made public.

Admins set how much one customer can post at `/team/limits`: each limit can be changed or
switched off.

## Checks

```bash
npm test
npm run lint
npm run build
```
