import { query } from "../db.js";

export type Platform = "meta" | "google";

export type CampaignRow = {
  platform: Platform;
  account_id: string;
  campaign_id: string;
  name: string;
  status: string | null;
  objective: string | null;
  currency: string | null;
  raw: unknown;
};

export type DailyMetricRow = {
  platform: Platform;
  account_id: string;
  campaign_id: string;
  date: string;
  spend: string;
  impressions: string;
  clicks: string;
  conversions: string;
  conversion_value: string;
  currency: string;
  source: "api" | "demo";
};

function upsertSql(table: string, columns: string[], keys: string[]) {
  const list = columns.join(", ");
  const updates = columns
    .filter((c) => !keys.includes(c))
    .map((c) => `${c} = excluded.${c}`)
    .join(", ");

  return `
    insert into ${table} (${list}, synced_at)
    select ${list}, now() from jsonb_populate_recordset(null::${table}, $1::jsonb)
    on conflict (${keys.join(", ")}) do update set ${updates}, synced_at = now()
  `;
}

const CAMPAIGNS_SQL = upsertSql(
  "ad_campaigns",
  ["platform", "account_id", "campaign_id", "name", "status", "objective", "currency", "raw"],
  ["platform", "account_id", "campaign_id"],
);

const METRICS_SQL = upsertSql(
  "ad_daily_metrics",
  [
    "platform",
    "account_id",
    "campaign_id",
    "date",
    "spend",
    "impressions",
    "clicks",
    "conversions",
    "conversion_value",
    "currency",
    "source",
  ],
  ["platform", "account_id", "campaign_id", "date"],
);

async function upsert(sql: string, rows: unknown[]) {
  if (rows.length === 0) return 0;
  const { rowCount } = await query(sql, [JSON.stringify(rows)]);
  return rowCount ?? 0;
}

export const upsertCampaigns = (rows: CampaignRow[]) => upsert(CAMPAIGNS_SQL, rows);
export const upsertDailyMetrics = (rows: DailyMetricRow[]) => upsert(METRICS_SQL, rows);
