import type { CampaignRow, DailyMetricRow, Platform } from "../ads/store.js";
import type { AnomalyKind } from "../anomalies/detect.js";
import { type ShopifyOrder, toOrderRow } from "../shopify/orders.js";
import { day } from "../sync-runs.js";

type DemoCampaign = {
  platform: Platform;
  id: string;
  name: string;
  objective: string;
  spend: number;
  cpm: number;
  ctr: number;
  cvr: number;
  aov: number;
};

type Effect = { spend?: number; ctr?: number; cvr?: number };

export type DemoAnomaly = {
  kind: AnomalyKind;
  platform: Platform;
  campaign_id: string;
  dates: string[];
  description: string;
};

export const DEMO_ACCOUNTS: Record<Platform, string> = {
  meta: "demo-meta",
  google: "demo-google",
};

export const DEMO_SHOP = "demo-shop.myshopify.com";

const CAMPAIGNS: DemoCampaign[] = [
  {
    platform: "meta",
    id: "meta-prospecting",
    name: "Prospecting - Broad",
    objective: "OUTCOME_SALES",
    spend: 420,
    cpm: 11,
    ctr: 0.012,
    cvr: 0.022,
    aov: 68,
  },
  {
    platform: "meta",
    id: "meta-retargeting",
    name: "Retargeting - 7d",
    objective: "OUTCOME_SALES",
    spend: 160,
    cpm: 18,
    ctr: 0.021,
    cvr: 0.045,
    aov: 74,
  },
  {
    platform: "meta",
    id: "meta-advantage",
    name: "Advantage+ Shopping",
    objective: "OUTCOME_SALES",
    spend: 310,
    cpm: 13,
    ctr: 0.015,
    cvr: 0.03,
    aov: 71,
  },
  {
    platform: "google",
    id: "google-brand",
    name: "Brand Search",
    objective: "SEARCH",
    spend: 90,
    cpm: 120,
    ctr: 0.1,
    cvr: 0.08,
    aov: 79,
  },
  {
    platform: "google",
    id: "google-generic",
    name: "Generic Search",
    objective: "SEARCH",
    spend: 260,
    cpm: 38,
    ctr: 0.045,
    cvr: 0.028,
    aov: 66,
  },
  {
    platform: "google",
    id: "google-pmax",
    name: "Performance Max",
    objective: "PERFORMANCE_MAX",
    spend: 350,
    cpm: 9,
    ctr: 0.011,
    cvr: 0.035,
    aov: 70,
  },
];

const ANOMALIES: {
  kind: AnomalyKind;
  campaign: string;
  daysAgo: number[];
  effect: (daysAgo: number) => Effect;
  description: string;
}[] = [
  {
    kind: "spend_spike",
    campaign: "meta-prospecting",
    daysAgo: [2],
    effect: () => ({ spend: 3, cvr: 0.35 }),
    description: "Spend tripled while conversions stayed flat",
  },
  {
    kind: "conversion_drop",
    campaign: "google-pmax",
    daysAgo: [5, 6],
    effect: () => ({ cvr: 0 }),
    description: "Conversions dropped to zero with normal spend",
  },
  {
    kind: "ctr_drop",
    campaign: "google-generic",
    daysAgo: [9],
    effect: () => ({ ctr: 0.3 }),
    description: "CTR fell by 70% with the same impressions",
  },
  {
    kind: "roas_decline",
    campaign: "meta-retargeting",
    daysAgo: [6, 5, 4, 3, 2, 1, 0],
    effect: (d) => ({ cvr: 0.3 + d * 0.1 }),
    description: "Conversion rate and ROAS declining every day for a week",
  },
  {
    kind: "zero_spend",
    campaign: "google-brand",
    daysAgo: [13],
    effect: () => ({ spend: 0 }),
    description: "Campaign stopped delivering for a day",
  },
];

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function effectFor(campaign: string, daysAgo: number): Effect {
  return ANOMALIES.filter((a) => a.campaign === campaign && a.daysAgo.includes(daysAgo)).reduce(
    (acc, a) => ({ ...acc, ...a.effect(daysAgo) }),
    {},
  );
}

const dateDaysAgo = (to: Date, daysAgo: number) =>
  day(new Date(to.getTime() - daysAgo * 86_400_000));

export function generateDemoAds(to: Date, days: number, seed = 42) {
  const rand = random(seed);
  const noise = () => 0.9 + rand() * 0.2;

  const campaigns: CampaignRow[] = CAMPAIGNS.map((c) => ({
    platform: c.platform,
    account_id: DEMO_ACCOUNTS[c.platform],
    campaign_id: c.id,
    name: c.name,
    status: "ACTIVE",
    objective: c.objective,
    currency: "USD",
    raw: null,
  }));

  const metrics: DailyMetricRow[] = [];
  for (const c of CAMPAIGNS) {
    for (let daysAgo = days - 1; daysAgo >= 0; daysAgo--) {
      const date = dateDaysAgo(to, daysAgo);
      const weekday = new Date(date).getUTCDay();
      const weekend = weekday === 0 || weekday === 6 ? 1.1 : 1;
      const effect = effectFor(c.id, daysAgo);

      const spend = c.spend * weekend * noise() * (effect.spend ?? 1);
      const impressions = Math.round((spend / (c.cpm * noise())) * 1000);
      const clicks = Math.round(impressions * c.ctr * noise() * (effect.ctr ?? 1));
      const conversions = Math.round(clicks * c.cvr * noise() * (effect.cvr ?? 1));
      const value = conversions * c.aov * noise();

      metrics.push({
        platform: c.platform,
        account_id: DEMO_ACCOUNTS[c.platform],
        campaign_id: c.id,
        date,
        spend: spend.toFixed(2),
        impressions: String(impressions),
        clicks: String(clicks),
        conversions: String(conversions),
        conversion_value: value.toFixed(2),
        currency: "USD",
        source: "demo",
      });
    }
  }

  const anomalies: DemoAnomaly[] = ANOMALIES.filter((a) => a.daysAgo.every((d) => d < days)).map(
    (a) => ({
      kind: a.kind,
      platform: CAMPAIGNS.find((c) => c.id === a.campaign)!.platform,
      campaign_id: a.campaign,
      dates: a.daysAgo.map((d) => dateDaysAgo(to, d)).sort(),
      description: a.description,
    }),
  );

  return { campaigns, metrics, anomalies };
}

export function generateDemoOrders(metrics: DailyMetricRow[], seed = 42) {
  const rand = random(seed);
  const conversions = new Map<string, number>();
  for (const m of metrics) {
    conversions.set(m.date, (conversions.get(m.date) ?? 0) + Number(m.conversions));
  }

  const orders: ShopifyOrder[] = [];
  for (const [date, count] of [...conversions].sort()) {
    for (let i = 0; i < Math.round(count * 1.2); i++) {
      const id = 1001 + orders.length;
      const price = (40 + rand() * 70).toFixed(2);
      const createdAt = `${date}T${String(Math.floor(rand() * 24)).padStart(2, "0")}:00:00Z`;
      orders.push({
        legacyResourceId: String(id),
        name: `#${id}`,
        createdAt,
        updatedAt: createdAt,
        processedAt: createdAt,
        cancelledAt: null,
        currencyCode: "USD",
        test: false,
        displayFinancialStatus: "PAID",
        displayFulfillmentStatus: "FULFILLED",
        customer: null,
        subtotalPriceSet: { shopMoney: { amount: price } },
        totalDiscountsSet: null,
        totalTaxSet: null,
        totalPriceSet: { shopMoney: { amount: price } },
        totalRefundedSet: null,
        customerJourneySummary: null,
      });
    }
  }

  return orders.map((o) => toOrderRow(DEMO_SHOP, o));
}
