import type { Platform } from "../ads/store.js";
import { query } from "../db.js";

export type AnomalyKind =
  "spend_spike" | "conversion_drop" | "ctr_drop" | "roas_decline" | "zero_spend";

export type CampaignDay = {
  platform: Platform;
  campaign_id: string;
  name: string;
  date: string;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
};

export const METRICS = ["spend", "ctr", "cvr", "roas"] as const;

type Metrics = Record<(typeof METRICS)[number], number>;

export type Anomaly = {
  kind: AnomalyKind;
  platform: Platform;
  campaign_id: string;
  name: string;
  dates: string[];
  actual: Metrics;
  baseline: Metrics;
};

const MIN_DECLINE_DAYS = 3;

const ratio = (a: number, b: number) => (b > 0 ? a / b : 0);

const metrics = (d: CampaignDay): Metrics => ({
  spend: d.spend,
  ctr: ratio(d.clicks, d.impressions),
  cvr: ratio(d.conversions, d.clicks),
  roas: ratio(d.revenue, d.spend),
});

function median(values: number[]) {
  const sorted = values.toSorted((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

const combine = (list: Metrics[], fn: (values: number[]) => number) =>
  Object.fromEntries(METRICS.map((key) => [key, fn(list.map((m) => m[key]))])) as Metrics;

function classify(m: Metrics, base: Metrics): AnomalyKind | null {
  if (m.spend === 0) return base.spend > 0 ? "zero_spend" : null;
  if (m.spend > base.spend * 2) return "spend_spike";
  if (m.cvr < base.cvr * 0.2) return "conversion_drop";
  if (m.ctr < base.ctr * 0.5) return "ctr_drop";
  if (m.roas < base.roas * 0.75) return "roas_decline";
  return null;
}

function detectCampaign(days: CampaignDay[]): Anomaly[] {
  const { platform, campaign_id, name } = days[0]!;
  const daily = days.map((d) => ({ date: d.date, ...metrics(d) }));
  const active = daily.filter((m) => m.spend > 0);
  const baseline = combine(active, median);

  const runs: { kind: AnomalyKind; days: typeof daily }[] = [];
  let previous: AnomalyKind | null = null;
  for (const d of daily) {
    const kind = classify(d, baseline);
    if (kind && kind === previous) runs.at(-1)!.days.push(d);
    else if (kind) runs.push({ kind, days: [d] });
    previous = kind;
  }

  return runs
    .filter((r) => r.kind !== "roas_decline" || r.days.length >= MIN_DECLINE_DAYS)
    .map((r) => ({
      kind: r.kind,
      platform,
      campaign_id,
      name,
      dates: r.days.map((d) => d.date),
      actual: combine(r.days, mean),
      baseline,
    }));
}

export function detectAnomalies(rows: CampaignDay[]) {
  const campaigns = new Map<string, CampaignDay[]>();
  for (const row of rows.toSorted((a, b) => a.date.localeCompare(b.date))) {
    const key = `${row.platform}:${row.campaign_id}`;
    const list = campaigns.get(key) ?? [];
    campaigns.set(key, list);
    list.push(row);
  }

  return [...campaigns.values()]
    .filter((days) => days.length >= 7)
    .flatMap(detectCampaign)
    .sort((a, b) => b.dates.at(-1)!.localeCompare(a.dates.at(-1)!));
}

export async function findAnomalies(days: number) {
  const { rows } = await query<CampaignDay>(
    `
    select
      m.platform,
      m.campaign_id,
      c.name,
      to_char(m.date, 'YYYY-MM-DD') as date,
      sum(m.spend)::float8 as spend,
      sum(m.impressions)::float8 as impressions,
      sum(m.clicks)::float8 as clicks,
      sum(m.conversions)::float8 as conversions,
      sum(m.conversion_value)::float8 as revenue
    from ad_daily_metrics m
    join ad_campaigns c using (platform, account_id, campaign_id)
    where m.date >= current_date - ($1::int - 1)
    group by m.platform, m.campaign_id, c.name, m.date
    `,
    [days],
  );
  return detectAnomalies(rows);
}
