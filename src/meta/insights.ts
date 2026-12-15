import type { CampaignRow, DailyMetricRow } from "../ads/store.js";
import { metaAll } from "./client.js";

type ActionStat = { action_type: string; value: string };

export type MetaInsight = {
  campaign_id: string;
  campaign_name: string;
  date_start: string;
  spend?: string;
  impressions?: string;
  clicks?: string;
  account_currency: string;
  actions?: ActionStat[];
  action_values?: ActionStat[];
};

export type MetaCampaign = {
  id: string;
  name: string;
  status?: string;
  objective?: string;
};

const PURCHASE_TYPES = ["omni_purchase", "purchase", "offsite_conversion.fb_pixel_purchase"];

function purchases(stats: ActionStat[] = []) {
  for (const type of PURCHASE_TYPES) {
    const stat = stats.find((s) => s.action_type === type);
    if (stat) return stat.value;
  }
  return "0";
}

export function fetchInsights(accountId: string, from: string, to: string) {
  return metaAll<MetaInsight>(`act_${accountId}/insights`, {
    level: "campaign",
    time_increment: "1",
    time_range: JSON.stringify({ since: from, until: to }),
    fields: [
      "campaign_id",
      "campaign_name",
      "spend",
      "impressions",
      "clicks",
      "actions",
      "action_values",
      "account_currency",
    ].join(","),
    limit: "500",
  });
}

export function fetchCampaigns(accountId: string) {
  return metaAll<MetaCampaign>(`act_${accountId}/campaigns`, {
    fields: "id,name,status,objective",
    limit: "500",
  });
}

export function toMetricRow(accountId: string, insight: MetaInsight): DailyMetricRow {
  return {
    platform: "meta",
    account_id: accountId,
    campaign_id: insight.campaign_id,
    date: insight.date_start,
    spend: insight.spend ?? "0",
    impressions: insight.impressions ?? "0",
    clicks: insight.clicks ?? "0",
    conversions: purchases(insight.actions),
    conversion_value: purchases(insight.action_values),
    currency: insight.account_currency,
    source: "api",
  };
}

export function toCampaignRows(
  accountId: string,
  insights: MetaInsight[],
  campaigns: MetaCampaign[],
): CampaignRow[] {
  const byId = new Map(campaigns.map((c) => [c.id, c]));
  const rows = new Map<string, CampaignRow>();

  for (const insight of insights) {
    const campaign = byId.get(insight.campaign_id);
    rows.set(insight.campaign_id, {
      platform: "meta",
      account_id: accountId,
      campaign_id: insight.campaign_id,
      name: campaign?.name ?? insight.campaign_name,
      status: campaign?.status ?? null,
      objective: campaign?.objective ?? null,
      currency: insight.account_currency,
      raw: campaign ?? null,
    });
  }

  return [...rows.values()];
}
