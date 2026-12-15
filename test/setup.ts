import { afterAll, afterEach, beforeEach, vi } from "vitest";
import { closeDb, query } from "../src/db.js";

beforeEach(async () => {
  await query(
    "truncate shopify_orders, ad_daily_metrics, ad_campaigns, sync_runs restart identity",
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

afterAll(async () => {
  await closeDb();
});
