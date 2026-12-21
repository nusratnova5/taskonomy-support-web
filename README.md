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
| `NEXT_PUBLIC_SUPABASE_URL` | the Taskonomy app's Supabase project address |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | its publishable key (never the service role key) |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` |

In Supabase, add `http://localhost:3000/auth/callback**` to the allowed redirect addresses. The `**` is needed because the address carries `?next=`.

Email and file storage settings are explained in `.env.example`. Set `SMTP_URL` and
`MAIL_FROM` before launch: without them nobody is told about replies, and the contact
form cannot send its private link.

The contact form limits requests per visitor using `x-forwarded-for`, so the site must
run behind a proxy that sets `x-real-ip`, or appends the visitor's address to
`x-forwarded-for`. Only the last address in that header is trusted.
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
