# Putting the site online

Needs a Linux server with Docker and Docker Compose, ports 80 and 443 open, and a DNS
record for `support.taskonomy.app` pointing to it.

## First time

```bash
git clone https://github.com/nusratnova5/taskonomy-support-web.git
cd taskonomy-support-web
cp .env.production.example .env
```

Fill in `.env`: the database password, `AUTH_SECRET` (`openssl rand -base64 32`), and
the email settings (`SMTP_HOST`, `SMTP_PASSWORD` and `MAIL_FROM`, or one `SMTP_URL`) and
`SUPPORT_ADMIN_EMAIL`. Without email nobody can create an account.

```bash
docker compose up -d --build
docker compose run --rm setup npm run admin:add -- you@example.com
```

Then create an account with that address at `/signup` and confirm it.

The address in `SUPPORT_ADMIN_EMAIL` gets an email for every new ticket, with a link into the
team inbox. Add it as an admin too, with the same command, and create its account at `/signup`,
or the link will not open for it.

## Update

```bash
git pull
docker compose up -d --build
```

## On Vercel

`vercel.json` runs the site in London (`lhr1`), next to the Supabase database (`eu-west-2`).
Every page reads the database, so if the database moves, change the region with it.
Run `npm run db:migrate` against the live database before pushing a change that adds a migration.

## Backups

The `backup` service writes to `./backups` once a day and keeps 14 days. Only root can read
them. These are on the
same server: **copy them somewhere else** (another server or object storage), or losing the
server loses the backups. With S3 file storage, turn on versioning in the bucket.

To restore (this replaces the current data):

```bash
docker compose stop app housekeeping
docker compose run --rm --no-deps -v taskonomy-support_files:/restore -e FILES_DIR=/restore backup sh /deploy/restore.sh /backups/db-DATE.dump /backups/files-DATE.tar.gz
docker compose run --rm setup        # brings an older backup up to the current tables
docker compose start app housekeeping
```

## Watching it

- Point an uptime monitor at `https://support.taskonomy.app/api/health`.
- Backups and housekeeping log `FAILED:` when they do not work (`docker compose logs backup
  housekeeping`). Nothing alerts you by itself.
- Server errors appear in `docker compose logs app`, one line each. Send them to a log or
  error service if you want alerts.
