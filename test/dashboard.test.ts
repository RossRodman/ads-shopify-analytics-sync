import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { upsertCampaigns, upsertDailyMetrics, type Platform } from "../src/ads/store.js";
import { getCampaigns, getDaily, getSummary } from "../src/dashboard/queries.js";
import { createDashboardServer } from "../src/dashboard/server.js";
import { query } from "../src/db.js";
import { day } from "../src/sync-runs.js";

const today = day(new Date());
const yesterday = day(new Date(Date.now() - 86_400_000));

const metric = (platform: Platform, date: string, spend: number, revenue: number) => ({
  platform,
  account_id: "acc",
  campaign_id: `${platform}-1`,
  date,
  spend: String(spend),
  impressions: "1000",
  clicks: "50",
  conversions: "5",
  conversion_value: String(revenue),
  currency: "USD",
  source: "api" as const,
});

async function order(id: number, price: number, extra = "") {
  await query(
    `insert into shopify_orders (shop, order_id, order_name, created_at, updated_at, currency, total_price, total_refunded, raw ${extra ? ", is_test, cancelled_at" : ""})
     values ('shop', $1, $2, now(), now(), 'USD', $3, 10, '{}' ${extra})`,
    [id, `#${id}`, price],
  );
}

beforeEach(async () => {
  await upsertCampaigns(
    (["meta", "google"] as const).map((platform) => ({
      platform,
      account_id: "acc",
      campaign_id: `${platform}-1`,
      name: `${platform} campaign`,
      status: "ACTIVE",
      objective: null,
      currency: "USD",
      raw: null,
    })),
  );
  await upsertDailyMetrics([
    metric("meta", today, 100, 300),
    metric("meta", yesterday, 100, 100),
    metric("google", today, 200, 400),
  ]);
  await order(1, 210);
  await order(2, 110);
  await order(3, 999, ", true, null");
  await order(4, 999, ", false, now()");
});

describe("dashboard queries", () => {
  it("summarises spend, revenue and ROAS", async () => {
    expect(await getSummary(7)).toEqual({
      spend: 400,
      ad_revenue: 800,
      conversions: 15,
      orders: 2,
      revenue: 300,
      roas: 2,
      mer: 0.75,
      cpa: 400 / 15,
    });
  });

  it("returns one row per day with ROAS per platform", async () => {
    const daily = await getDaily(7);

    expect(daily).toHaveLength(7);
    expect(daily.at(-1)).toEqual({
      date: today,
      meta_spend: 100,
      google_spend: 200,
      meta_roas: 3,
      google_roas: 2,
      shop_revenue: 300,
    });
    expect(daily.at(-2)).toMatchObject({ meta_roas: 1, google_roas: null });
    expect(daily[0]).toMatchObject({ meta_spend: 0, google_spend: 0, meta_roas: null });
  });

  it("ranks campaigns by spend", async () => {
    const campaigns = await getCampaigns(7);

    expect(campaigns.map((c) => [c.name, c.spend, c.roas])).toEqual([
      ["google campaign", 200, 2],
      ["meta campaign", 200, 2],
    ]);
    expect(await getCampaigns(1)).toHaveLength(2);
    expect((await getCampaigns(1)).find((c) => c.platform === "meta")?.spend).toBe(100);
  });
});

describe("dashboard server", () => {
  const server = createDashboardServer();
  let base = "";

  beforeAll(async () => {
    await new Promise<void>((resolve) => server.listen(0, resolve));
    base = `http://localhost:${(server.address() as AddressInfo).port}`;
  });

  afterAll(() => {
    server.close();
  });

  it("serves the page, assets and api", async () => {
    const page = await fetch(base);
    expect(page.headers.get("content-type")).toContain("text/html");
    expect(await page.text()).toContain("ROAS Dashboard");

    expect((await fetch(`${base}/app.js`)).status).toBe(200);
    expect((await fetch(`${base}/style.css`)).status).toBe(200);

    const summary = await (await fetch(`${base}/api/summary?days=7`)).json();
    expect(summary).toMatchObject({ spend: 400, roas: 2 });

    const daily = await (await fetch(`${base}/api/daily?days=9999`)).json();
    expect(daily).toHaveLength(365);

    expect(await (await fetch(`${base}/api/anomalies`)).json()).toEqual([]);
  });

  it("returns 404 for unknown paths", async () => {
    expect((await fetch(`${base}/../package.json`)).status).toBe(404);
    expect((await fetch(`${base}/nope`)).status).toBe(404);
  });
});
