import { describe, expect, it } from "vitest";
import { syncMeta } from "../src/meta/sync.js";
import { json, keyCounts, mockFetch, rows, syncRuns } from "./helpers.js";

const insight = (campaign: string, date: string, spend: string) => ({
  campaign_id: campaign,
  campaign_name: `Campaign ${campaign}`,
  date_start: date,
  spend,
  impressions: "1000",
  clicks: "40",
  account_currency: "USD",
  actions: [
    { action_type: "purchase", value: "2" },
    { action_type: "omni_purchase", value: "3" },
  ],
  action_values: [{ action_type: "omni_purchase", value: "150.25" }],
});

function mockMeta(spend: string) {
  mockFetch((url) => {
    if (url.pathname.endsWith("/campaigns")) {
      return json({ data: [{ id: "c1", name: "Spring Sale", status: "ACTIVE" }] });
    }
    if (url.searchParams.get("after")) return json({ data: [insight("c2", "2026-12-01", spend)] });

    const next = new URL(url);
    next.searchParams.set("after", "page-2");
    return json({
      data: [insight("c1", "2026-12-01", spend), insight("c1", "2026-12-02", spend)],
      paging: { next: next.toString() },
    });
  });
}

describe("meta sync", () => {
  it("does not duplicate daily metrics when run twice", async () => {
    mockMeta("10.50");
    await syncMeta();
    mockMeta("99.99");
    await syncMeta();

    expect(await keyCounts("ad_daily_metrics", "platform, account_id, campaign_id, date")).toEqual({
      total: 3,
      unique: 3,
    });
    expect(
      await rows("select distinct spend, conversions, conversion_value from ad_daily_metrics"),
    ).toEqual([{ spend: "99.99", conversions: "3.00", conversion_value: "150.25" }]);
    expect(await rows("select campaign_id, name from ad_campaigns order by 1")).toEqual([
      { campaign_id: "c1", name: "Spring Sale" },
      { campaign_id: "c2", name: "Campaign c2" },
    ]);
    expect((await syncRuns()).map((r) => r.status)).toEqual(["success", "success"]);
  });

  it("records a failed run", async () => {
    mockFetch(() => json({ error: { message: "Invalid OAuth access token", code: 190 } }, 400));

    await expect(syncMeta()).rejects.toThrow("Invalid OAuth access token");
    expect(await syncRuns()).toEqual([
      {
        source: "meta",
        status: "failed",
        rows_upserted: 0,
        error: "Meta API error 190: Invalid OAuth access token",
      },
    ]);
  });
});
