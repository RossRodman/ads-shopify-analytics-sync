import { config } from "../config.js";
import { query } from "../db.js";
import { failSyncRun, finishSyncRun, startSyncRun } from "../sync-runs.js";
import { shopDomain } from "./auth.js";
import { fetchOrders, toOrderRow, type OrderRow } from "./orders.js";

const COLUMNS = [
  "shop",
  "order_id",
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
];

const UPSERT_SQL = `
  insert into shopify_orders (${COLUMNS.join(", ")}, synced_at)
  select ${COLUMNS.join(", ")}, now()
  from jsonb_populate_recordset(null::shopify_orders, $1::jsonb)
  on conflict (shop, order_id) do update set
    ${COLUMNS.filter((c) => c !== "shop" && c !== "order_id")
      .map((c) => `${c} = excluded.${c}`)
      .join(",\n    ")},
    synced_at = now()
`;

export async function upsertOrders(rows: OrderRow[]) {
  if (rows.length === 0) return 0;
  const { rowCount } = await query(UPSERT_SQL, [JSON.stringify(rows)]);
  return rowCount ?? 0;
}

export async function syncShopifyOrders(days = config.SYNC_LOOKBACK_DAYS) {
  const shop = shopDomain();
  const to = new Date();
  const from = new Date(to.getTime() - days * 86_400_000);
  const runId = await startSyncRun("shopify", from, to);

  try {
    let total = 0;
    for await (const orders of fetchOrders(from)) {
      total += await upsertOrders(orders.map((o) => toOrderRow(shop, o)));
    }
    await finishSyncRun(runId, total);
    return total;
  } catch (err) {
    await failSyncRun(runId, err);
    throw err;
  }
}
