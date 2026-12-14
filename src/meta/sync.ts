import { upsertCampaigns, upsertDailyMetrics } from "../ads/store.js";
import { config } from "../config.js";
import { failSyncRun, finishSyncRun, startSyncRun } from "../sync-runs.js";
import { accountId } from "./client.js";
import { fetchCampaigns, fetchInsights, toCampaignRows, toMetricRow } from "./insights.js";

const day = (d: Date) => d.toISOString().slice(0, 10);

export async function syncMeta(days = config.SYNC_LOOKBACK_DAYS) {
  const account = accountId();
  const to = new Date();
  const from = new Date(to.getTime() - days * 86_400_000);
  const runId = await startSyncRun("meta", from, to);

  try {
    const [insights, campaigns] = await Promise.all([
      fetchInsights(account, day(from), day(to)),
      fetchCampaigns(account),
    ]);

    await upsertCampaigns(toCampaignRows(account, insights, campaigns));
    const total = await upsertDailyMetrics(insights.map((i) => toMetricRow(account, i)));

    await finishSyncRun(runId, total);
    return total;
  } catch (err) {
    await failSyncRun(runId, err);
    throw err;
  }
}
