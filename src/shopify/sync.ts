import { upserter } from "../db.js";
import { runSync } from "../sync-runs.js";
import { shopDomain } from "./auth.js";
import { fetchOrders, toOrderRow, type OrderRow } from "./orders.js";

export const upsertOrders = upserter<OrderRow>(
  "shopify_orders",
  ["shop", "order_id"],
  [
    "order_name",
    "created_at",
    "updated_at",
    "processed_at",
    "cancelled_at",
    "currency",
    "subtotal_price",
    "total_discounts",
    "total_tax",
    "total_price",
    "total_refunded",
    "financial_status",
    "fulfillment_status",
    "customer_id",
    "is_test",
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "landing_site",
    "raw",
  ],
);

export function syncShopifyOrders() {
  const shop = shopDomain();

  return runSync("shopify", async ({ from }) => {
    let total = 0;
    for await (const orders of fetchOrders(from)) {
      total += await upsertOrders(orders.map((o) => toOrderRow(shop, o)));
    }
    return total;
  });
}
