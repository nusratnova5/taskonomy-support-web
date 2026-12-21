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

```bash
npm run db:migrate
npm run admin:add -- you@example.com
npm run dev
```

To take someone off the team: `npm run admin:remove -- you@example.com`.

## Checks

```bash
npm test
npm run lint
npm run build
```
