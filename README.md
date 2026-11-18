# Ajinkya Tour & Travels

Ashtavinayak Yatra booking platform built with **Next.js 15 App Router**, **PostgreSQL + Drizzle ORM**, **Tailwind CSS v4**, **Auth.js v5**, and **Razorpay** — supporting guest pilgrim bookings, partner broker portals, and full fleet/pricing/decommission operations.

## Portals & Routes

- **Public Pilgrim Storefront**
  - `/` — Search trips by origin city (`MUMBAI`, `PUNE`, `NASHIK`), date, vehicle class, and view the Ashtavinayak 8-temple circuit timeline.
  - `/trips/[id]` — Interactive bus seat map (Lower/Upper deck, Sleeper/Seater, Ladies-only adjacent rules) or Full-Vehicle Private Car package selection, boarding/dropping points, and optional broker referral code (`SYT2026`).
  - `/checkout/[holdToken]` — 7-minute Redis-free PostgreSQL-backed seat hold countdown, passenger form, live GST + pricing breakdown, and Razorpay checkout.
  - `/ticket/[pnr]` & `/api/tickets/[pnr]/pdf` — E-ticket view with Yatra route spine and downloadable PDF ticket.
  - `/track` — Track booking by PNR + registered phone number, download PDF, or cancel eligible bookings.
- **Broker Portal (`/broker`)**
  - `/broker/register` — Agency onboarding with multipart KYC document uploads (`PAN_CARD`, `GST_CERTIFICATE`, `ADDRESS_PROOF`).
  - `/broker`, `/broker/book`, `/broker/bookings`, `/broker/ledger`, `/broker/rates`, `/broker/profile` — Partner dashboard, on-behalf bookings, commission ledger (`EARNED` / `REVERSED` / `PAID`), and rate schedule.
- **Operations Admin Console (`/admin`)**
  - `/admin` — Operational KPIs and chronological `audit_logs`.
  - `/admin/brokers` — Searchable broker table, KYC document viewer (`/api/kyc/[docId]`), Approve / Reject (with required reason) / Suspend, global & per-broker commission overrides, and payout recording.
  - `/admin/fleet` — Drawer CRUD for routes + ordered stops, vehicles (with `vehicleSeatLayoutSchema` presets & validation), and trip schedules (atomically materializing `trip_seats`).
  - `/admin/decommission` — 3-step vehicle decommission wizard (effective date -> dry-run impact preview -> registration confirmation) and idempotent Refund Queue with retry action (`FLAGGED -> REFUND_INITIATED -> REFUNDED / REFUND_FAILED`).
  - `/admin/pricing` — Priority-ordered dynamic pricing rules (`LOW_INVENTORY_SURGE`, `FESTIVE_MULTIPLIER`, `WEEKEND_SURCHARGE`, `FLAT_ADJUSTMENT`), global surge ceiling (`system_settings.max_surge_multiplier_bps`), and Live Fare Preview Simulator.

## Key Engineering Invariants

- **Integer Money & Percentages**: All fares, commissions, and adjustments are stored in integer **paise**; all commission/tax/surge rates are stored in integer **basis points** (`bps`, where `100 bps = 1%`).
- **Concurrency-Safe Inventory**: Seat holds use `SELECT ... FOR UPDATE` row locking in PostgreSQL; active bookings enforce uniqueness with the partial unique index `booking_seats_active_trip_seat_uidx` (`WHERE is_active = true`).
- **Outbox & Webhooks**: Emails/WhatsApp dispatches write to `notification_outbox` inside database transactions and are delivered asynchronously via `/api/cron/dispatch-outbox`. Razorpay payment captures are idempotent and automatically initiate refunds if a 7-minute seat hold expired prior to payment capture.
- **Timezones**: Database stores `timestamptz` in UTC; user interfaces format all departure/arrival/audit timestamps in `Asia/Kolkata` (`IST`).

## Local Setup

1. **Install dependencies**:
   ```bash
   pnpm install
   ```

2. **Configure environment**:
   Copy `.env.example` to `.env` and set your PostgreSQL `DATABASE_URL`, `AUTH_SECRET`, Razorpay test keys, Resend API key, and `CRON_SECRET`:
   ```bash
   cp .env.example .env
   ```

3. **Run database migrations & seed initial data**:
   ```bash
   pnpm db:migrate
   pnpm db:seed
   ```

4. **Start the development server**:
   ```bash
   pnpm dev
   ```

## Seeded Demo Accounts (Local Testing)

After running `pnpm db:seed`:

| Role | Email | Password | Notes |
| :--- | :--- | :--- | :--- |
| Admin | `admin@ajinkyatours.in` | `AdminYatra#2026` | Full access to `/admin` |
| Approved Broker | `broker@sahyadriyatra.in` | `BrokerYatra#2026` | Referral code `SYT2026` (8% tier) |
| Pending Broker | `pending@konkantravels.in` | `PendingYatra#2026` | Awaits admin approval in `/admin/brokers` |

## Cron & Webhook Endpoints

- `POST /api/webhooks/razorpay` — Verifies HMAC signature (`x-razorpay-signature`) and finalizes payment idempotently.
- `POST /api/cron/sweep-holds` — Releases expired `HELD` seats (`Authorization: Bearer $CRON_SECRET`).
- `POST /api/cron/dispatch-outbox` — Delivers pending rows in `notification_outbox` (`Authorization: Bearer $CRON_SECRET`).

## Verification Commands

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

To also run the **live PostgreSQL concurrency, auto-refund, and decommission integration tests** against a migrated database:

```bash
RUN_LIVE_DB_TESTS=true pnpm test
```

