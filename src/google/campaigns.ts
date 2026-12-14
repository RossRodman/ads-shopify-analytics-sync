import type { CampaignRow, DailyMetricRow } from "../ads/store.js";
import { gaql } from "./client.js";

export type GoogleCampaignRow = {
  campaign: { id: string; name: string; status?: string; advertisingChannelType?: string };
  customer: { currencyCode: string };
  segments: { date: string };
  metrics: {
    costMicros?: string;
    impressions?: string;
    clicks?: string;
    conversions?: number;
    conversionsValue?: number;
  };
};

export function fetchCampaignMetrics(from: string, to: string) {
  return gaql<GoogleCampaignRow>(`
    SELECT
      campaign.id,
      campaign.name,
      campaign.status,
      campaign.advertising_channel_type,
      customer.currency_code,
      segments.date,
      metrics.cost_micros,
      metrics.impressions,
      metrics.clicks,
      metrics.conversions,
      metrics.conversions_value
    FROM campaign
    WHERE segments.date BETWEEN '${from}' AND '${to}'
  `);
}

export function toMetricRow(accountId: string, row: GoogleCampaignRow): DailyMetricRow {
  const { campaign, customer, segments, metrics } = row;
  return {
    platform: "google",
    account_id: accountId,
    campaign_id: campaign.id,
    date: segments.date,
    spend: String(Number(metrics.costMicros ?? 0) / 1_000_000),
    impressions: metrics.impressions ?? "0",
    clicks: metrics.clicks ?? "0",
    conversions: String(metrics.conversions ?? 0),
    conversion_value: String(metrics.conversionsValue ?? 0),
    currency: customer.currencyCode,
    source: "api",
  };
}

export function toCampaignRows(accountId: string, rows: GoogleCampaignRow[]): CampaignRow[] {
  const campaigns = new Map<string, CampaignRow>();

  for (const { campaign, customer } of rows) {
    campaigns.set(campaign.id, {
      platform: "google",
      account_id: accountId,
      campaign_id: campaign.id,
      name: campaign.name,
      status: campaign.status ?? null,
      objective: campaign.advertisingChannelType ?? null,
      currency: customer.currencyCode,
      raw: campaign,
    });
  }

  return [...campaigns.values()];
}
