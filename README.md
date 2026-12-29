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

Email and file storage settings are explained in `.env.example`. Set the email settings
(`SMTP_HOST`, `SMTP_PASSWORD`, `MAIL_FROM`) before launch: without them nobody can confirm a new account or reset a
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

### Updating the guides and FAQs

`content:import` fills an empty site once. To bring later changes in `content/guides.md`
and `content/faqs.json` to a site that already has them, compare with the version it was filled from:

```bash
git show <old-commit>:content/guides.md > /tmp/guides-old.md
git show <old-commit>:content/faqs.json > /tmp/faqs-old.json
npm run content:update -- /tmp/guides-old.md /tmp/faqs-old.json
npm run content:update -- /tmp/guides-old.md /tmp/faqs-old.json --apply
```

The first run only lists what would change. A guide is replaced only if its title and text
are still exactly the old ones, so nothing the team edited, renamed or deleted is touched.
Drafts stay drafts. New FAQs are
added; an answer is replaced only if it is still the old one. Leave out the FAQ file to update the guides only. The site shows the new text within a few minutes.

The team can also add pictures from the guide editor; those are kept with the uploaded files. Pictures for `content/guides.md` go in `public/guides/` as WebP, at twice the size they are shown, and are written as
`![what it shows](/guides/file.webp)`. Deploy the site before running `content:update`, so the
pictures are there when the text is. Use an account with made-up data, never a customer's.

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
