import { upsertCampaigns, upsertDailyMetrics } from "../ads/store.js";
import { config } from "../config.js";
import { query } from "../db.js";
import { runSync } from "../sync-runs.js";
import { DEMO_ACCOUNTS, generateDemoAds } from "./generate.js";

export function seedDemoAds() {
  return runSync("demo", async ({ to }) => {
    const { campaigns, metrics } = generateDemoAds(to, config.SYNC_LOOKBACK_DAYS);
    await query("delete from ad_campaigns where account_id = any($1)", [
      Object.values(DEMO_ACCOUNTS),
    ]);
    await upsertCampaigns(campaigns);
    return upsertDailyMetrics(metrics);
  });
}
