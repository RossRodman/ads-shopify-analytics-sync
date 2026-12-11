# ads-shopify-analytics-sync

Syncs a Shopify store, Meta Ads and Google Ads into Postgres, with an idempotent re-sync of the last 28 days, a ROAS dashboard and an anomaly report.

## Requirements

- Node.js 22+
- Docker

## Getting started

```bash
cp .env.example .env
npm install
npm run db:up
npm run db:migrate
npm run dev
```

## Database schema

| Table              | Key                                         | Purpose                                  |
| ------------------ | ------------------------------------------- | ---------------------------------------- |
| `shopify_orders`   | `(shop, order_id)`                          | Orders from the Shopify store            |
| `ad_campaigns`     | `(platform, account_id, campaign_id)`       | Meta and Google Ads campaigns            |
| `ad_daily_metrics` | `(platform, account_id, campaign_id, date)` | Daily spend and conversions per campaign |
| `sync_runs`        | `id`                                        | Log of every sync run                    |

Natural keys make every sync an upsert, so re-running a sync over the same date range never creates duplicates.

## Scripts

| Script                      | Description                 |
| --------------------------- | --------------------------- |
| `npm run dev`               | Run in watch mode           |
| `npm run build`             | Compile to `dist`           |
| `npm start`                 | Run the compiled build      |
| `npm run typecheck`         | Type-check without emitting |
| `npm run lint`              | Lint                        |
| `npm run format`            | Format with Prettier        |
| `npm run db:up` / `db:down` | Start / stop Postgres       |
| `npm run db:migrate`        | Apply pending migrations    |
