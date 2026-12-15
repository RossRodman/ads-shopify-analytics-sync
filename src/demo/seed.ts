import { upsertCampaigns, upsertDailyMetrics } from "../ads/store.js";
import { config } from "../config.js";
import { query } from "../db.js";
import { runSync } from "../sync-runs.js";
import { upsertOrders } from "../shopify/sync.js";
import { DEMO_ACCOUNTS, DEMO_SHOP, generateDemoAds, generateDemoOrders } from "./generate.js";

export function seedDemo() {
  return runSync("demo", async ({ to }) => {
    const { campaigns, metrics } = generateDemoAds(to, config.SYNC_LOOKBACK_DAYS);
    await query("delete from ad_campaigns where account_id = any($1)", [
      Object.values(DEMO_ACCOUNTS),
    ]);
    await query("delete from shopify_orders where shop = $1", [DEMO_SHOP]);
    await upsertCampaigns(campaigns);
    const rows = await upsertDailyMetrics(metrics);
    return rows + (await upsertOrders(generateDemoOrders(metrics)));
  });
}
