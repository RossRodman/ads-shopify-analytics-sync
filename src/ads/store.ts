import { upserter } from "../db.js";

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

export const upsertCampaigns = upserter<CampaignRow>(
  "ad_campaigns",
  ["platform", "account_id", "campaign_id"],
  ["name", "status", "objective", "currency", "raw"],
);

export const upsertDailyMetrics = upserter<DailyMetricRow>(
  "ad_daily_metrics",
  ["platform", "account_id", "campaign_id", "date"],
  ["spend", "impressions", "clicks", "conversions", "conversion_value", "currency", "source"],
);
