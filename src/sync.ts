import { closeDb } from "./db.js";
import { seedDemoAds } from "./demo/seed.js";
import { syncGoogleAds } from "./google/sync.js";
import { syncMeta } from "./meta/sync.js";
import { syncShopifyOrders } from "./shopify/sync.js";

const jobs: Record<string, () => Promise<number>> = {
  shopify: syncShopifyOrders,
  meta: syncMeta,
  google: syncGoogleAds,
  demo: seedDemoAds,
};

async function main() {
  const name = process.argv[2] ?? "";
  const job = jobs[name];
  if (!job) throw new Error(`Usage: npm run sync -- <${Object.keys(jobs).join("|")}>`);

  const count = await job();
  console.log(`${name}: upserted ${count} rows`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(closeDb);
