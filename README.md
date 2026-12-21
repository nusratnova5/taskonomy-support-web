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

## Checks

```bash
npm test
npm run lint
npm run build
```
