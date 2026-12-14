import { upsertCampaigns, upsertDailyMetrics } from "../ads/store.js";
import { day, runSync } from "../sync-runs.js";
import { accountId } from "./client.js";
import { fetchCampaigns, fetchInsights, toCampaignRows, toMetricRow } from "./insights.js";

export function syncMeta() {
  const account = accountId();

  return runSync("meta", async ({ from, to }) => {
    const [insights, campaigns] = await Promise.all([
      fetchInsights(account, day(from), day(to)),
      fetchCampaigns(account),
    ]);
    await upsertCampaigns(toCampaignRows(account, insights, campaigns));
    return upsertDailyMetrics(insights.map((i) => toMetricRow(account, i)));
  });
}
