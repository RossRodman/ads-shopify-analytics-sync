import { describe, expect, it } from "vitest";
import { type CampaignDay, detectAnomalies, findAnomalies } from "../src/anomalies/detect.js";
import { createReport } from "../src/anomalies/report.js";
import { generateDemoAds } from "../src/demo/generate.js";
import { seedDemoAds } from "../src/demo/seed.js";
import { json, mockFetch } from "./helpers.js";

function demoRows(to: Date) {
  const { campaigns, metrics, anomalies } = generateDemoAds(to, 28);
  const rows: CampaignDay[] = metrics.map((m) => ({
    platform: m.platform,
    campaign_id: m.campaign_id,
    name: campaigns.find((c) => c.campaign_id === m.campaign_id)!.name,
    date: m.date,
    spend: Number(m.spend),
    impressions: Number(m.impressions),
    clicks: Number(m.clicks),
    conversions: Number(m.conversions),
    revenue: Number(m.conversion_value),
  }));
  return { rows, anomalies };
}

const key = (a: { kind: string; campaign_id: string; dates: string[] }) =>
  `${a.kind} ${a.campaign_id} ${a.dates.at(-1)}`;

describe("anomaly detection", () => {
  it("finds every planted anomaly and nothing else", () => {
    for (let i = 0; i < 60; i++) {
      const { rows, anomalies } = demoRows(new Date(Date.UTC(2026, 0, 1 + i * 6)));
      const found = detectAnomalies(rows);

      expect(found.map(key).sort()).toEqual(anomalies.map(key).sort());
      for (const a of found) {
        const planted = anomalies.find((p) => p.campaign_id === a.campaign_id)!;
        expect(planted.dates).toEqual(expect.arrayContaining(a.dates));
      }
    }
  });

  it("ignores a stable campaign", () => {
    const rows: CampaignDay[] = Array.from({ length: 14 }, (_, i) => ({
      platform: "meta",
      campaign_id: "stable",
      name: "Stable",
      date: `2026-12-${String(i + 1).padStart(2, "0")}`,
      spend: 100 + (i % 3) * 5,
      impressions: 10_000,
      clicks: 150 + (i % 2) * 10,
      conversions: 5,
      revenue: 300 + (i % 4) * 20,
    }));

    expect(detectAnomalies(rows)).toEqual([]);
  });

  it("reads anomalies from the database", async () => {
    await seedDemoAds();
    const found = await findAnomalies(28);

    expect(found.map((a) => a.kind).sort()).toEqual([
      "conversion_drop",
      "ctr_drop",
      "roas_decline",
      "spend_spike",
      "zero_spend",
    ]);
    const [latest] = found;
    expect(latest).toMatchObject({ kind: "roas_decline", name: "Retargeting - 7d" });
    expect(latest!.actual.roas).toBeLessThan(latest!.baseline.roas * 0.75);
  });
});

describe("anomaly report", () => {
  it("sends totals and anomalies to Claude and returns the report", async () => {
    await seedDemoAds();
    let request: Record<string, unknown> = {};
    mockFetch((url, body) => {
      expect(url.pathname).toBe("/v1/messages");
      request = JSON.parse(body);
      return json({
        id: "msg_1",
        type: "message",
        role: "assistant",
        model: "claude-opus-5-5",
        content: [{ type: "text", text: "## Overview\nSpend is up." }],
        stop_reason: "end_turn",
        usage: { input_tokens: 1, output_tokens: 1 },
      });
    });

    const report = await createReport(28);

    expect(request).toMatchObject({ model: "claude-opus-5-5", fallbacks: "default" });
    const prompt = JSON.stringify(request.messages);
    expect(prompt).toContain("Totals");
    expect(prompt).toContain('\\"Performance Max\\": conversion_drop');
    expect(report).toMatch(/^## Overview\nSpend is up\.\n\n## Anomalies\n/);
    expect(report.match(/^- /gm)).toHaveLength(5);
  });

  it("fails when the model declines", async () => {
    await seedDemoAds();
    mockFetch(() =>
      json({
        id: "msg_2",
        type: "message",
        role: "assistant",
        model: "claude-opus-5-5",
        content: [],
        stop_reason: "refusal",
        usage: { input_tokens: 1, output_tokens: 0 },
      }),
    );

    await expect(createReport(28)).rejects.toThrow("declined");
  });

  it("skips the model when there is nothing to report", async () => {
    mockFetch(() => {
      throw new Error("should not be called");
    });

    expect(await createReport(28)).toBe("No anomalies found in the last 28 days.");
  });
});
