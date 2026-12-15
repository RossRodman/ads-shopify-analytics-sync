# ads-shopify-analytics-sync

Syncs orders from a Shopify dev store and campaign metrics from Meta Ads and Google Ads (test accounts) into Postgres. Every sync re-reads the last 28 days and upserts by natural keys, so running it again never creates duplicates. On top of the data there is a ROAS dashboard and an AI report about anomalies.

![Dashboard](docs/screens/dashboard-light.png)

_All screenshots and the example report use demo data from `npm run seed:demo`, not real store or ad account data._

## Features

- **Shopify sync**: orders over the GraphQL Admin API, with the access token obtained via client credentials.
- **Meta Ads sync**: daily campaign insights from the Marketing API.
- **Google Ads sync**: daily campaign metrics from the Google Ads API (GAQL).
- **Idempotent re-sync** of the last 28 days. Every run is logged in `sync_runs`.
- **ROAS dashboard** with:
  - spend, ROAS, CPA, Shopify revenue and MER;
  - daily charts per platform;
  - an anomalies table and a campaigns table.
- **Anomaly detection**: spend spikes, days without spend, conversion drops, CTR drops and ROAS declines.
- **AI report**: Claude explains each anomaly, its likely cause and what to check next.
- **Demo data** with planted anomalies, so everything works without any API keys.

## Stack

- Node.js 22, TypeScript, PostgreSQL 17
- Shopify Admin GraphQL API, Meta Marketing API, Google Ads API
- Claude API (`@anthropic-ai/sdk`)
- Chart.js, Vitest, ESLint, Prettier, GitHub Actions

## Quick start with demo data

No API keys are needed.

```bash
cp .env.example .env
npm install
npm run db:up
npm run db:migrate
npm run seed:demo
npm run dashboard
```

Open http://localhost:3000.

`seed:demo` generates 28 days of Meta and Google campaigns plus Shopify orders, with five planted anomalies. It only replaces its own demo rows and keeps data from real syncs.

If port 5432 is already taken, set `DB_PORT=5433` in `.env` and change the port in `DATABASE_URL` to match.

## Connecting real accounts

Fill in `.env` for the platforms you want to sync. Each sync only needs its own keys.

> **Test accounts.** The project is built for a Shopify dev store and Meta and Google Ads test accounts. Test ad accounts do not deliver ads, so their campaigns come back with zero spend and conversions. To see the dashboard and anomaly report with realistic numbers, use `npm run seed:demo`. Demo rows are stored under separate accounts (`demo-meta`, `demo-google`, `demo-shop.myshopify.com`) and never mix with synced data.

### Shopify

1. Create a dev store and an app in the Shopify Dev Dashboard.
2. Give the app the Admin API scopes `read_orders` and `read_customers`.
3. Install the app on the dev store.
4. Fill in `.env`:

| Variable                | Value                                   |
| ----------------------- | --------------------------------------- |
| `SHOPIFY_SHOP`          | `your-store.myshopify.com`              |
| `SHOPIFY_CLIENT_ID`     | App client ID                           |
| `SHOPIFY_CLIENT_SECRET` | App client secret                       |
| `SHOPIFY_API_VERSION`   | Admin API version, by default `2026-10` |

The access token is requested with the client credentials grant and refreshed automatically.

### Meta Ads

1. Create an app with the Marketing API at developers.facebook.com.
2. Generate a token with the `ads_read` permission. A system user token from Business Manager does not expire.
3. Fill in `.env`:

| Variable             | Value                                  |
| -------------------- | -------------------------------------- |
| `META_ACCESS_TOKEN`  | Access token                           |
| `META_AD_ACCOUNT_ID` | Ad account ID with the prefix, `act_…` |
| `META_API_VERSION`   | Graph API version, by default `v25.0`  |

### Google Ads

1. In a Google Ads manager account, open **API Center** and copy the developer token. A token with test access works with test accounts.
2. In Google Cloud, enable the Google Ads API and create an OAuth client.
3. Get a refresh token for the `https://www.googleapis.com/auth/adwords` scope, for example with the OAuth Playground.
4. Fill in `.env`:

| Variable                       | Value                                         |
| ------------------------------ | --------------------------------------------- |
| `GOOGLE_ADS_DEVELOPER_TOKEN`   | Developer token                               |
| `GOOGLE_ADS_CLIENT_ID`         | OAuth client ID                               |
| `GOOGLE_ADS_CLIENT_SECRET`     | OAuth client secret                           |
| `GOOGLE_ADS_REFRESH_TOKEN`     | Refresh token                                 |
| `GOOGLE_ADS_LOGIN_CUSTOMER_ID` | Manager account ID, if access goes through it |
| `GOOGLE_ADS_CUSTOMER_ID`       | Ad account ID, dashes are fine                |
| `GOOGLE_ADS_API_VERSION`       | API version, by default `v22`                 |

### Claude

| Variable            | Value                                              |
| ------------------- | -------------------------------------------------- |
| `ANTHROPIC_API_KEY` | API key from the Claude Console                    |
| `ANTHROPIC_MODEL`   | Model for the report, by default `claude-opus-5-5` |

Without a key, `npm run report` still prints the list of anomalies, just without the AI text.

## Sync

```bash
npm run sync:shopify
npm run sync:meta
npm run sync:google
```

Each run re-reads the last `SYNC_LOOKBACK_DAYS` days (28 by default). Late conversions, refunds and edited orders are updated in place.

Every table has a natural primary key, and rows are written with `insert … on conflict do update`. Running a sync twice over the same range leaves exactly the same rows.

| Table              | Key                                         | Data                                     |
| ------------------ | ------------------------------------------- | ---------------------------------------- |
| `shopify_orders`   | `(shop, order_id)`                          | Orders from the Shopify store            |
| `ad_campaigns`     | `(platform, account_id, campaign_id)`       | Meta and Google Ads campaigns            |
| `ad_daily_metrics` | `(platform, account_id, campaign_id, date)` | Daily spend and conversions per campaign |
| `sync_runs`        | `id`                                        | Status and row count of every sync run   |

## Dashboard

`npm run dashboard` serves the dashboard on `PORT` (3000 by default). You can switch between 7, 14 and 28 days, and it follows the system light or dark theme.

| Metric          | Formula                                                      |
| --------------- | ------------------------------------------------------------ |
| ROAS            | Ad revenue reported by the platforms / ad spend              |
| CPA             | Ad spend / conversions                                       |
| Shopify revenue | Order total minus refunds, without test and cancelled orders |
| MER             | Shopify revenue / total ad spend                             |

Screenshots below show demo data.

| Dark theme                                     | Mobile                                       |
| ---------------------------------------------- | -------------------------------------------- |
| ![Dark theme](docs/screens/dashboard-dark.png) | ![Mobile](docs/screens/dashboard-mobile.png) |

The dashboard also exposes a JSON API: `/api/summary`, `/api/daily`, `/api/campaigns` and `/api/anomalies`, each with `?days=`.

## Anomalies and AI report

Each campaign day is compared with the campaign's median day over the period.

| Anomaly         | Rule                                         |
| --------------- | -------------------------------------------- |
| No spend        | Spend is 0 while the campaign usually spends |
| Spend spike     | Spend is more than 2× the usual              |
| Conversion drop | Conversion rate is below 20% of the usual    |
| CTR drop        | CTR is below 50% of the usual                |
| ROAS decline    | ROAS is below 75% of the usual for 3+ days   |

Consecutive days with the same anomaly are merged into one entry.

```bash
npm run report
npm run report -- 14
```

The report goes to the console and to `reports/YYYY-MM-DD.md`. Claude gets the account totals and the anomalies and writes an overview, a section per anomaly with the likely cause and what to check, and the top three next steps. It is told to use only the numbers it was given.

See a real report generated from the demo data: [docs/report-example.md](docs/report-example.md).

## Tests

```bash
npm test
```

Tests run against a separate `<database>_test` database that is created and migrated automatically. External APIs are mocked.

- **Shopify, Meta and Google syncs**: running twice does not create duplicates, and failed runs are logged.
- **Demo seed**: seeding twice gives the same rows and leaves data from real syncs untouched.
- **Anomaly detection**: finds exactly the planted anomalies over 60 different date ranges.
- **AI report**: the request to Claude, refusals, and skipping the model when there is nothing to report.
- **Dashboard**: the queries and the server.

```text
✓ test/shopify-sync.test.ts > shopify sync > does not duplicate orders when run twice
✓ test/meta-sync.test.ts > meta sync > does not duplicate daily metrics when run twice
✓ test/google-sync.test.ts > google ads sync > does not duplicate daily metrics when run twice
✓ test/demo-seed.test.ts > demo seed > produces the same rows when run twice and keeps api data
✓ test/anomalies.test.ts > anomaly detection > finds every planted anomaly and nothing else

Tests  19 passed (19)
```

GitHub Actions runs format, lint, typecheck, build, migrations (twice) and the tests against Postgres on every pull request.

## Scripts

| Script                      | Description                                 |
| --------------------------- | ------------------------------------------- |
| `npm run db:up` / `db:down` | Start / stop Postgres in Docker             |
| `npm run db:migrate`        | Apply pending migrations                    |
| `npm run sync -- <source>`  | Sync `shopify`, `meta`, `google` or `demo`  |
| `npm run seed:demo`         | Load demo campaigns and orders              |
| `npm run dashboard`         | Start the dashboard                         |
| `npm run report`            | Find anomalies and write the AI report      |
| `npm test`                  | Run the tests                               |
| `npm run dev`               | Check the database connection in watch mode |
| `npm run build` / `start`   | Compile to `dist` / run the build           |
| `npm run typecheck`         | Type-check                                  |
| `npm run lint`              | Lint                                        |
| `npm run format`            | Format with Prettier                        |

## Project structure

```text
migrations/        SQL migrations
public/            Dashboard page, styles and charts
src/shopify/       Shopify auth, orders query and sync
src/meta/          Meta Marketing API client and sync
src/google/        Google Ads auth, GAQL query and sync
src/ads/           Shared storage for campaigns and daily metrics
src/demo/          Demo data generator and seed
src/dashboard/     Dashboard queries and HTTP server
src/anomalies/     Anomaly detection and AI report
test/              Vitest tests
docs/              Screenshots and an example report
```
