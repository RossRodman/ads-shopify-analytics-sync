import { upsertCampaigns, upsertDailyMetrics } from "../ads/store.js";
import { day, runSync } from "../sync-runs.js";
import { fetchCampaignMetrics, toCampaignRows, toMetricRow } from "./campaigns.js";
import { customerId } from "./client.js";

export function syncGoogleAds() {
  const account = customerId();

  return runSync("google", async ({ from, to }) => {
    const rows = await fetchCampaignMetrics(day(from), day(to));
    await upsertCampaigns(toCampaignRows(account, rows));
    return upsertDailyMetrics(rows.map((r) => toMetricRow(account, r)));
  });
}
