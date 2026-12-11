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
npm run dev
```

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
