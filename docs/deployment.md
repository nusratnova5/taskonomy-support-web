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
`SMTP_URL` with `MAIL_FROM`. Without email nobody can create an account.

```bash
docker compose up -d --build
docker compose run --rm setup npm run admin:add -- you@example.com
```

Then create an account with that address at `/signup` and confirm it.

## Live chat

Fill in `GEMINI_API_KEY` in `.env` to turn the assistant on (optionally `GEMINI_MODEL`; check
Google's current model names; older ones are closed to new keys). Without a key every chat goes to the team. The free tier has
low limits, and when they are used up the chat hands off to the team on its own.

Chat uses long-lived connections (Server-Sent Events). The bundled Caddy passes them through
without buffering, also with `encode gzip`. If you put another proxy in front, turn off
response buffering for `/api/chat/`.

## Update

```bash
git pull
docker compose up -d --build
```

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
