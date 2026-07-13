# StakeDX USDT Bot

Telegram bot + Admin REST API for a USDT → INR selling platform.

> **Deploying to Railway?** Skip to [RAILWAY.md](./RAILWAY.md) for the exact steps
> (Postgres/Redis plugins, variable wiring, seeding, webhook vs polling).

## What's included (fully working)

- Telegram bot (Telegraf) — sell flow: amount → network → rate preview → order
  creation → wallet address → TXID submission → UPI/bank payout details
- Bilingual (English / Hindi), main menu, order tracking, order history, live rates, FAQ, support
- Tiered rate engine (10-49, 50-99, 100-499, 500-999, 1000+), cached in Redis
- Sequential order numbers: `SDX-2026-000001`
- Order status state machine with legal-transition guards (Pending → ... → Completed/Rejected/Cancelled/Hold)
- Admin REST API: JWT auth, role-based access (SUPER_ADMIN / MANAGER / SUPPORT), dashboard stats,
  revenue analytics, order search/approve/reject/hold/mark-status, rate & settings management,
  admin user management, promo codes, CSV export
- Security: Helmet, CORS, express-rate-limit (API) + Redis sliding-window limiter (bot),
  bcrypt password hashing, JWT auth, math captcha for new bot users, full audit log table
- Notifications: bot pushes a Telegram message to the user on every status change
- Extras wired: referral codes (auto-generated per user), promo codes (bonus % on rate),
  `/broadcast` admin command, `/maintenance on|off` mode, CSV export, daily analytics cron,
  nightly Postgres backup script
- Docker + docker-compose (app + Postgres + Redis)

## Scoped out / stubbed for a follow-up pass

These were in the spec but are genuinely separate sub-projects — I left clean integration points
rather than fake them:

- **2FA (TOTP) for admin login** — `otplib` is in `package.json`, `Admin.totpSecret` is in the schema,
  and the exact spot to verify the code is commented in `src/api/routes/auth.routes.js`.
- **On-chain TXID verification** — TXID format is validated (TRC20/ERC20 regex), but confirming the
  transfer actually landed on-chain (via TronGrid / Etherscan API) needs API keys from you first.
- **PDF receipts** — no PDF library wired in; easy to add with `pdfkit` once you confirm a template.
- **KYC document upload/review flow** — `User.kycStatus` enum exists; the actual upload handler isn't built.
- **Admin dashboard frontend** — this ships the API only. Say the word and I'll build a Next.js/React
  admin UI on top of it (matches your PallaPay dark-gold aesthetic if you want consistency).

## 1. Install

```bash
cd stakedx-usdt-bot
cp .env.example .env   # fill in BOT_TOKEN, wallets, JWT_SECRET, etc.
npm install
```

## 2. Local development (without Docker)

You need Postgres and Redis running locally, or point `DATABASE_URL`/`REDIS_URL` at hosted ones.

```bash
npx prisma migrate dev --name init
npm run seed        # creates default rate tiers + super admin (admin / ChangeMe123!)
npm run dev
```

## 3. Run with Docker (recommended for deployment)

```bash
docker compose up -d --build
docker compose exec app npm run seed
```

This starts the app on `:4000`, Postgres on `:5432`, Redis on `:6379`.

## 4. Telegram bot setup

1. Create a bot via [@BotFather](https://t.me/BotFather), copy the token into `BOT_TOKEN`.
2. Set `ADMIN_TELEGRAM_IDS` to your numeric Telegram user ID(s), comma-separated
   (get yours from [@userinfobot](https://t.me/userinfobot)).
3. Leave `BOT_WEBHOOK_URL` empty for long-polling (fine for low/medium volume). For production
   at scale, set it to your public HTTPS domain and Telegraf will register a webhook instead.

## 5. Admin setup

- Default login after seeding: `admin` / `ChangeMe123!` — **change this immediately**:
  ```
  POST /api/auth/login  { "username": "admin", "password": "ChangeMe123!" }
  ```
  then use the returned JWT to hit `POST /api/admins` and create your real accounts, and
  deactivate/rotate the seed account.
- Roles: `SUPER_ADMIN` (full access incl. admin management & tier deletion), `MANAGER` (orders,
  rates, promos), `SUPPORT` (view + order status changes only).

## 6. Admin API reference

Base URL: `http://localhost:4000/api` (all routes except `/auth/login` require
`Authorization: Bearer <token>`).

| Method | Path | Description |
|---|---|---|
| POST | `/auth/login` | Get JWT |
| GET | `/dashboard/stats` | Totals: orders, completed, pending, revenue |
| GET | `/dashboard/analytics/revenue` | Last 14 days, daily breakdown |
| GET | `/orders?search=&status=&page=&limit=` | Search/list orders |
| GET | `/orders/:id` | Order detail |
| POST | `/orders/:id/status` `{status, note}` | Transition order status (also notifies user on Telegram) |
| GET | `/orders/export/csv?status=&from=&to=` | CSV export |
| GET | `/rates/tiers` | List rate tiers |
| POST | `/rates/tiers` `{minAmount,maxAmount,rate}` | Create tier |
| PUT | `/rates/tiers/:id` | Update tier |
| DELETE | `/rates/tiers/:id` | Delete tier (SUPER_ADMIN) |
| GET/PUT | `/rates/settings` / `/rates/settings/:key` | Get/set key-value settings |
| GET/POST | `/admins` | List/create admin users (SUPER_ADMIN) |
| PUT | `/admins/:id/deactivate` | Deactivate an admin |
| GET/POST | `/promo` | List/create promo codes |
| PUT | `/promo/:id/toggle` | Enable/disable a promo |

Order statuses: `PENDING → AWAITING_CONFIRMATION → PAYMENT_RECEIVED → VERIFICATION → PROCESSING →
COMPLETED`, with `HOLD`, `REJECTED`, `CANCELLED` available at the appropriate points. Invalid
transitions (e.g. `COMPLETED → PENDING`) are rejected by the API.

## 7. Bot admin commands (in-Telegram, for numbers in `ADMIN_TELEGRAM_IDS`)

- `/broadcast <message>` — sends to every non-banned user
- `/maintenance on` / `/maintenance off` — pauses the bot for all non-admins

## 8. Folder structure

```
src/
  bot/            Telegraf bot: scenes, handlers, keyboards, i18n, middlewares
  api/             Express admin REST API: routes, middleware
  services/       Shared business logic (orders, rates, users, notifications, audit)
  config/         env, Prisma client, Redis client, logger
  jobs/           node-cron scheduled tasks
prisma/
  schema.prisma   Full DB schema (Users, Orders, Rates, Settings, Admin, Logs, PromoCode, etc.)
  seed.js         Default rate tiers + super admin
scripts/backup.sh Nightly pg_dump (wire your own S3/GCS upload)
```

## 9. Production checklist

- [ ] Rotate `JWT_SECRET` and the seeded admin password
- [ ] Put the API behind HTTPS (reverse proxy: Caddy/Nginx/Render/Railway TLS)
- [ ] Set real company wallet addresses (`WALLET_TRC20`, `WALLET_ERC20`)
- [ ] Wire on-chain TXID verification before trusting `PAYMENT_RECEIVED` fully
- [ ] Enable TOTP 2FA for SUPER_ADMIN accounts before going live with real volume
- [ ] Point `scripts/backup.sh` at real off-site storage
