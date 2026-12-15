import { describe, expect, it } from "vitest";
import { syncShopifyOrders } from "../src/shopify/sync.js";
import { json, keyCounts, mockFetch, rows, syncRuns } from "./helpers.js";

const money = (amount: string) => ({ shopMoney: { amount } });

const order = (id: number, price: string) => ({
  legacyResourceId: String(id),
  name: `#${id}`,
  createdAt: "2026-12-01T10:00:00Z",
  updatedAt: "2026-12-02T10:00:00Z",
  processedAt: null,
  cancelledAt: null,
  currencyCode: "USD",
  test: false,
  displayFinancialStatus: "PAID",
  displayFulfillmentStatus: "UNFULFILLED",
  customer: null,
  subtotalPriceSet: money(price),
  totalDiscountsSet: null,
  totalTaxSet: money("0"),
  totalPriceSet: money(price),
  totalRefundedSet: money("0"),
  customerJourneySummary: {
    lastVisit: {
      landingPage: "/",
      utmParameters: { source: "facebook", medium: "cpc", campaign: "spring" },
    },
  },
});

function mockShopify(price: string) {
  mockFetch((url, body) => {
    if (url.pathname === "/admin/oauth/access_token") {
      return json({ access_token: "shop-token", expires_in: 86_399 });
    }
    const after = JSON.parse(body).variables.after;
    const page = after
      ? { nodes: [order(1003, price)], pageInfo: { hasNextPage: false, endCursor: null } }
      : {
          nodes: [order(1001, price), order(1002, price)],
          pageInfo: { hasNextPage: true, endCursor: "page-2" },
        };
    return json({ data: { orders: page } });
  });
}

describe("shopify sync", () => {
  it("does not duplicate orders when run twice", async () => {
    mockShopify("10.00");
    await syncShopifyOrders();
    mockShopify("25.00");
    await syncShopifyOrders();

    expect(await keyCounts("shopify_orders", "shop, order_id")).toEqual({ total: 3, unique: 3 });
    expect(await rows("select distinct total_price, utm_campaign from shopify_orders")).toEqual([
      { total_price: "25.00", utm_campaign: "spring" },
    ]);
    expect(await syncRuns()).toEqual([
      { source: "shopify", status: "success", rows_upserted: 3, error: null },
      { source: "shopify", status: "success", rows_upserted: 3, error: null },
    ]);
  });

  it("records a failed run", async () => {
    mockFetch((url) =>
      url.pathname === "/admin/oauth/access_token"
        ? json({ access_token: "shop-token", expires_in: 86_399 })
        : json({ errors: [{ message: "Access denied" }] }),
    );

    await expect(syncShopifyOrders()).rejects.toThrow("Access denied");
    expect(await syncRuns()).toEqual([
      { source: "shopify", status: "failed", rows_upserted: 0, error: "Access denied" },
    ]);
  });
});
