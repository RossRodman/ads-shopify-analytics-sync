import { describe, expect, it } from "vitest";
import { query } from "../src/db.js";
import { generateDemoAds } from "../src/demo/generate.js";
import { seedDemo } from "../src/demo/seed.js";
import { keyCounts, rows } from "./helpers.js";

const snapshot = () =>
  rows(
    "select campaign_id, date::text, spend, clicks, conversions, conversion_value from ad_daily_metrics where source = 'demo' order by 1, 2",
  );

describe("demo seed", () => {
  it("produces the same rows when run twice and keeps api data", async () => {
    await query(
      "insert into ad_campaigns (platform, account_id, campaign_id, name) values ('meta', '123', 'real', 'Real')",
    );
    await query(
      "insert into ad_daily_metrics (platform, account_id, campaign_id, date, spend, currency) values ('meta', '123', 'real', '2026-12-01', 50, 'USD')",
    );

    await seedDemo();
    const first = await snapshot();
    const orders = await keyCounts("shopify_orders", "shop, order_id");
    await seedDemo();

    expect(await snapshot()).toEqual(first);
    expect(await keyCounts("shopify_orders", "shop, order_id")).toEqual(orders);
    expect(orders!.total).toBeGreaterThan(0);
    expect(orders!.unique).toBe(orders!.total);
    expect(await keyCounts("ad_daily_metrics", "platform, account_id, campaign_id, date")).toEqual({
      total: 6 * 28 + 1,
      unique: 6 * 28 + 1,
    });
    expect(await rows("select spend from ad_daily_metrics where source = 'api'")).toEqual([
      { spend: "50.00" },
    ]);
  });

  it("plants every anomaly inside the range", () => {
    const { anomalies } = generateDemoAds(new Date("2026-12-14T12:00:00Z"), 28);

    expect(anomalies.map((a) => a.kind)).toEqual([
      "spend_spike",
      "conversion_drop",
      "ctr_drop",
      "roas_decline",
      "zero_spend",
    ]);
    expect(anomalies.find((a) => a.kind === "spend_spike")?.dates).toEqual(["2026-12-12"]);
  });
});
