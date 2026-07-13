# Deploying to Railway

Railway doesn't run `docker-compose.yml` — each piece (app, Postgres, Redis) is its own
service/plugin, wired together with environment variable references. Here's the exact flow.

## 1. Create the project

1. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**
   (push this folder to a GitHub repo first) — or **Empty Project** and use the Railway CLI
   to push this folder directly.
2. Railway will detect the `Dockerfile` and `railway.json` automatically and use the
   Dockerfile builder (no Nixpacks guessing needed).

## 2. Add Postgres

1. In the project canvas: **+ New** → **Database** → **Add PostgreSQL**.
2. Railway auto-provisions it and exposes a `DATABASE_URL` variable on that plugin.

## 3. Add Redis

1. **+ New** → **Database** → **Add Redis**.
2. Railway exposes a `REDIS_URL` variable on that plugin.

## 4. Wire the variables into your app service

Open your app service → **Variables** tab → add:

| Variable | Value |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (reference the Postgres plugin) |
| `REDIS_URL` | `${{Redis.REDIS_URL}}` (reference the Redis plugin) |
| `BOT_TOKEN` | your BotFather token |
| `ADMIN_TELEGRAM_IDS` | your numeric Telegram ID(s), comma-separated |
| `SUPPORT_USERNAME` | e.g. `@StakeDXSupport` |
| `JWT_SECRET` | long random string (`openssl rand -hex 32`) |
| `WALLET_TRC20` | your TRC20 wallet address |
| `WALLET_ERC20` | your ERC20 wallet address |
| `MIN_USDT` | `10` |
| `MAX_USDT` | `0` (unlimited) |
| `ORDER_PREFIX` | `SDX` |
| `NODE_ENV` | `production` |
| `BOT_WEBHOOK_URL` | leave empty (see note below) |

Railway injects `PORT` automatically — the app already reads `process.env.PORT`, don't set it manually.

Use Railway's variable-reference syntax (`${{ServiceName.VAR}}`) instead of copy-pasting the
actual connection string, so it stays correct if the plugin ever rotates credentials.

## 5. Deploy

Push to your connected branch (or `railway up` via CLI). Railway will:
1. Build the Docker image
2. Run `npx prisma migrate deploy && node src/index.js` (from `railway.json`)
3. Health-check `/health` before marking the deploy live

## 6. Seed the database (one-time)

After the first successful deploy, run the seed job once via the Railway CLI:

```bash
railway run npm run seed
```

This creates default rate tiers and the seed admin (`admin` / `ChangeMe123!`) — log in and
change that password immediately via `POST /api/auth/login` then `POST /api/admins`.

## 7. Bot mode: polling vs webhook

Long-polling (`BOT_WEBHOOK_URL` empty) works fine on Railway and is the simplest option —
Railway keeps the process alive continuously, so polling has no real downside at small/medium
volume. If you later want webhook mode: go to your app service → **Settings** → **Networking**
→ generate a public domain, then set `BOT_WEBHOOK_URL` to that domain (no `https://` prefix,
just the host) and redeploy.

## 8. Logs & backups

- Logs: Railway's **Deployments** → **View Logs** tab (the app also writes to `logs/` inside
  the container, which is ephemeral — for persistent log storage, pipe `winston` to an external
  service later, e.g. Logtail or Better Stack).
- `scripts/backup.sh` (nightly pg_dump cron) works, but its output lands in the container's
  ephemeral filesystem. On Railway, either add a Volume for `/app/backups`, or point the
  script's commented-out `aws s3 cp` line at real object storage — local-only backups vanish
  on redeploy.

## Notes

- `docker-compose.yml` is kept in this repo for **local development only** (`docker compose up`
  spins up Postgres + Redis + the app on your machine) — Railway ignores it entirely.
- `.env` / `.env.example` are still useful for local dev; on Railway, use the Variables tab
  instead of an `.env` file.
