import dotenv from "dotenv";
import { defineConfig } from "vitest/config";

dotenv.config({ quiet: true });

const url = new URL(
  process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/analytics",
);
url.pathname = `${url.pathname}_test`;
process.env.DATABASE_URL = url.toString();

export default defineConfig({
  test: {
    globalSetup: "test/global-setup.ts",
    setupFiles: "test/setup.ts",
    fileParallelism: false,
    env: {
      DATABASE_URL: url.toString(),
      SHOPIFY_SHOP: "test-shop.myshopify.com",
      SHOPIFY_CLIENT_ID: "client-id",
      SHOPIFY_CLIENT_SECRET: "client-secret",
      META_ACCESS_TOKEN: "meta-token",
      META_AD_ACCOUNT_ID: "act_123",
      GOOGLE_ADS_CLIENT_ID: "google-client-id",
      GOOGLE_ADS_CLIENT_SECRET: "google-client-secret",
      GOOGLE_ADS_REFRESH_TOKEN: "google-refresh-token",
      GOOGLE_ADS_DEVELOPER_TOKEN: "developer-token",
      GOOGLE_ADS_CUSTOMER_ID: "123-456-7890",
      ANTHROPIC_API_KEY: "anthropic-key",
    },
  },
});
