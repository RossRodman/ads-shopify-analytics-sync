import { describe, expect, it } from "vitest";
import { syncGoogleAds } from "../src/google/sync.js";
import { json, keyCounts, mockFetch, rows, syncRuns } from "./helpers.js";

const result = (id: string, date: string, costMicros: string) => ({
  campaign: { id, name: `Campaign ${id}`, status: "ENABLED", advertisingChannelType: "SEARCH" },
  customer: { currencyCode: "EUR" },
  segments: { date },
  metrics: {
    costMicros,
    impressions: "500",
    clicks: "25",
    conversions: 2.5,
    conversionsValue: 80.4,
  },
});

function mockGoogle(costMicros: string) {
  mockFetch((url, body) => {
    if (url.host === "oauth2.googleapis.com") {
      return json({ access_token: "google-token", expires_in: 3599 });
    }
    if (JSON.parse(body).pageToken)
      return json({ results: [result("222", "2026-12-01", costMicros)] });
    return json({
      results: [result("111", "2026-12-01", costMicros), result("111", "2026-12-02", costMicros)],
      nextPageToken: "page-2",
    });
  });
}

describe("google ads sync", () => {
  it("does not duplicate daily metrics when run twice", async () => {
    mockGoogle("12340000");
    await syncGoogleAds();
    mockGoogle("99990000");
    await syncGoogleAds();

    expect(await keyCounts("ad_daily_metrics", "platform, account_id, campaign_id, date")).toEqual({
      total: 3,
      unique: 3,
    });
    expect(await rows("select distinct account_id, spend, currency from ad_daily_metrics")).toEqual(
      [{ account_id: "1234567890", spend: "99.99", currency: "EUR" }],
    );
    expect((await syncRuns()).map((r) => r.status)).toEqual(["success", "success"]);
  });

  it("records a failed run", async () => {
    mockFetch((url) =>
      url.host === "oauth2.googleapis.com"
        ? json({ access_token: "google-token", expires_in: 3599 })
        : json({ error: { code: 403, status: "PERMISSION_DENIED" } }, 403),
    );

    await expect(syncGoogleAds()).rejects.toThrow("403");
    const [run] = await syncRuns();
    expect(run).toMatchObject({ source: "google", status: "failed", rows_upserted: 0 });
    expect(run?.error).toContain("PERMISSION_DENIED");
  });
});
